# speckeeper

<!--@embedoc:ssot_text id="README-101"-->
[![npm version](https://badge.fury.io/js/speckeeper.svg)](https://www.npmjs.com/package/speckeeper)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D22.5.0-brightgreen)](https://nodejs.org)
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-102"-->
**TypeScript-first specification validation framework.** speckeeper

- validates the consistency of a design and its integrity with external SSOTs, with bidirectional traceability between tests and specifications
- validates, generates, resolves and traces the impact of [SSOT Contracts](https://www.npmjs.com/package/ssot-contracts) (Contracts, Instances and `ssot.config.yaml`), read at run time
- ties each fragment of the code, the tests and the documents to the requirements written in that SSOT
<!--@embedoc:end-->

## Why speckeeper?

<!--@embedoc:ssot_text id="README-103"-->
Requirements and design documents often drift from the implementation. **speckeeper** treats specifications as **code**: type-safe, version-controlled, and continuously validated against your actual artifacts (tests, OpenAPI, DDL, annotated code).

```
speckeeper.config.ts (sources)
    │
    ├─► Global Source Scan  → Find spec IDs in OpenAPI / DDL / annotations
    │         │
    │         ▼
    │    MatchMap (specId → matches)
    │         │
    │         ▼
    ├─► Deep Validation     → Model-level structural checks (optional)
    │
design/*.ts
    │
    ├─► speckeeper lint     → Design integrity (IDs, references, phase gates)
    ├─► speckeeper check    → External SSOT validation (global scan + deep validation)
    └─► speckeeper impact   → Change impact analysis with traceability
```
<!--@embedoc:end-->

## Features

<!--@embedoc:ssot_text id="README-104"-->
- **TypeScript as SSOT**: define requirements, architecture and design in type-safe TypeScript
- **YAML as SSOT**: or write them as YAML Instances of the Contracts that the package ships, and tie each declaration, test and document to them
- **Design validation**: lint rules for ID uniqueness, reference integrity, circular dependencies and phase gates
- **External SSOT validation**: one global scan across OpenAPI, DDL and annotations, with optional deep validation per model
- **Traceability**: relationships across model levels (L0-L3), with impact analysis
- **Scaffold from Mermaid**: `_models/` skeletons from a Mermaid flowchart, with class-based artifact resolution
- **Custom models**: domain-specific models (Runbooks, Policies, etc.)
- **Agent-native**: domain-specific semantic reasoning is inside the toolchain. Higher-level agents do not need to know every design quality heuristic: they invoke speckeeper and consume structured findings
- **CI-ready**: built-in lint, drift detection and coverage checks
- **SSOT Contracts engine**: `speckeeper ssot validate`, `generate`, `resolve`, `impact` and the `speckeeper/ssot` library read `ssot.config.yaml` at run time, with the options, exit codes and JSON output of the `ssot-contracts` commands of the same name
<!--@embedoc:end-->

## Installation

<!--@embedoc:ssot_text id="README-105"-->
```bash
npm install speckeeper

# Verify installation
npx speckeeper --help
```
<!--@embedoc:end-->

## Quick Start

### 1. Define your metamodel as a Mermaid flowchart

<!--@embedoc:ssot_text id="README-111"-->
Create a Markdown file (e.g. `requirements.md`) with a Mermaid flowchart of the relationships between your specification entities:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/quick-start/requirements.md" region="flowchart" fence="none"-->
```mermaid
flowchart TB
  subgraph L0[Business]
    UC[Use Cases]
    TERM[Glossary]
  end
  subgraph L1[Requirements]
    FR[Functional Requirements]
    NFR[Non-Functional Requirements]
  end
  subgraph External[External Artifacts]
    API[OpenAPI Spec]
    DDL[Database Schema]
    UT[Unit Tests]
  end

  FR -->|refines| UC
  FR -->|implements| API
  FR -->|verifiedBy| UT
  FR -->|implements| DDL

  class UC,TERM,FR,NFR speckeeper
  class FR,NFR requirement
  class UC usecase
  class TERM term
  class API openapi
  class DDL sqlschema
  class UT test
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-112"-->
Key concepts:

- `class ... speckeeper` marks the nodes that speckeeper manages.
- The other `class` lines assign **artifact classes**: the class gives the name of the model and its file, and nodes of one class share a model.
- The classes of external nodes (`openapi`, `sqlschema`, `test`) describe the type of the artifact.
- `subgraph` gives the model level (L0–L3).
- `implements` and `verifiedBy` edges define the relationship semantics.
<!--@embedoc:end-->

### 2. Scaffold models

<!--@embedoc:test_example file="test/docs/readme/quick-start/commands.sh" region="scaffold"-->
```bash
npx speckeeper scaffold --source requirements.md
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-113"-->
This generates:

- `design/_models/`: model classes with a base schema and lint rules
- `design/*.ts`: spec data files that use `defineSpecs()`
- `design/index.ts`: the entry point, which joins the spec files with `mergeSpecs()`

See [Scaffold Mermaid Specification](./docs/scaffold-mermaid-spec.md) for the full input format.
<!--@embedoc:end-->

### 3. Fill in your specifications

<!--@embedoc:ssot_text id="README-114"-->
The generated schemas have `id`, `name`, `description` and `relations`. Add the fields of your specifications to the schema of the model:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/quick-start/design/_models/requirement.ts" region="schema"-->
```typescript
// design/_models/requirement.ts
export const RequirementSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  // Fields added to the generated schema
  type: z.enum(['functional', 'non-functional']),
  priority: z.enum(['must', 'should', 'could']),
  acceptanceCriteria: z.array(z.object({
    id: z.string(),
    description: z.string(),
    verificationMethod: z.enum(['test', 'review', 'demo', 'inspection']),
  })),
  relations: z.array(RelationSchema).optional(),
});
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-115"-->
Write the specifications in the spec data files of `design/`. Each file pairs the instance of a model with its data by `defineSpecs()`:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/quick-start/design/requirement.ts" region="specs"-->
```typescript
// design/requirement.ts
import { defineSpecs } from 'speckeeper';
import type { Requirement } from './_models/requirement';
import { RequirementModel } from './_models/requirement';

const requirements: Requirement[] = [
  {
    id: 'FR-001',
    name: 'User Authentication',
    type: 'functional',
    description: 'Users can authenticate using email and password',
    priority: 'must',
    acceptanceCriteria: [
      { id: 'FR-001-01', description: 'Valid credentials grant access', verificationMethod: 'test' },
      { id: 'FR-001-02', description: 'Invalid credentials show error', verificationMethod: 'test' },
    ],
    relations: [{ type: 'refines', target: 'UC-001' }],
  },
];

export default defineSpecs(
  [RequirementModel.instance, requirements],
);
```
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/quick-start/design/usecase.ts" region="specs"-->
```typescript
// design/usecase.ts
import { defineSpecs } from 'speckeeper';
import type { Usecase } from './_models/usecase';
import { UsecaseModel } from './_models/usecase';

const usecases: Usecase[] = [
  { id: 'UC-001', name: 'Sign in', description: 'A user signs in to the service' },
];

export default defineSpecs(
  [UsecaseModel.instance, usecases],
);
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-116"-->
Write `speckeeper.config.ts`, which imports the design and names the sources that hold the spec IDs. `scaffold` does not write this file.

`design/index.ts` already joins the generated spec files. Add only the spec files that you create yourself to it.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/quick-start/speckeeper.config.ts" region="config"-->
```typescript
// speckeeper.config.ts
import { defineConfig } from 'speckeeper';
import design from './design/index';

export default defineConfig({
  models: design.models,
  specs: design.specs,
  sources: [
    { type: 'annotation', paths: ['tests/**/*.test.ts'], relation: 'verifiedBy' },
  ],
  coverage: { transitiveRelations: ['refines'] },
});
```
<!--@embedoc:end-->

### 4. Run validation

<!--@embedoc:test_example file="test/docs/readme/quick-start/commands.sh" region="validate"-->
```bash
# Validate design integrity
npx speckeeper lint

# Check the specs against the sources, with the coverage
npx speckeeper check --coverage

# Analyze change impact
npx speckeeper impact FR-001
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-117"-->
An LLM can also audit the quality of the requirements (optional; needs `@aaac/runtime` and an API key):

```bash
npm install --save-dev @aaac/runtime
npx speckeeper audit-requirements --adapter openai
```

> **Alternative**: `npx speckeeper init` creates a minimal project with generic starter templates. Use it to build the models from scratch. See [Model Definition Guide](./docs/model-guide.md) for details.
<!--@embedoc:end-->

## CLI Commands

<!--@embedoc:ssot_text id="README-201"-->
> **Full CLI reference:** [docs/cli-reference.md](./docs/cli-reference.md) | **Machine-readable contract:** [cli-contract.yaml](./cli-contract.yaml)
<!--@embedoc:end-->

### Deterministic Commands

<!--@embedoc:command_table ids="CMD-INIT,CMD-BUILD,CMD-LINT,CMD-CHECK,CMD-DRIFT,CMD-IMPACT,CMD-INSIGHTS,CMD-NEW,CMD-SCAFFOLD,CMD-CONVERT"-->
| Command | Description |
| --- | --- |
| `speckeeper init` | Initialize a new speckeeper project with starter templates |
| `speckeeper build` | Generate human-readable (docs/) and machine-readable (specs/) artifacts from TS models |
| `speckeeper lint` | Validate TS model consistency and integrity |
| `speckeeper check [type]` | Check consistency with external SSOT (OpenAPI, DDL, annotations and custom scanners) |
| `speckeeper drift` | Detect differences between generated docs/specs/ and committed files |
| `speckeeper impact <id>` | Analyze the change impact scope of a specified ID, place in the code or test |
| `speckeeper insights` | Export spec relation edges as ExternalInsight JSON |
| `speckeeper new <type>` | Create a new element with auto-generated ID |
| `speckeeper scaffold` | Generate _models/ from a mermaid flowchart definition |
| `speckeeper convert <file>` | Convert a TS spec data file to YAML format |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-202"-->
- `check --coverage` also verifies the coverage of the specs (see [Transitive coverage](#transitive-coverage)).
- `check --format json` writes the same failures, counts and exit code as one JSON document, for CI and other tools. Its form is `CheckReport` in the [CLI reference](./docs/cli-reference.md#checkreport).
- `convert` fails when the output file already exists.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="DOC-201"-->
The relative paths of the config are resolved against the folder of the project: the folder of the config file found by searching from the current directory upwards, or the current directory with `--config` and without a config file. Paths given on the command line stay relative to the current directory.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-203"-->
- These paths are relative paths of the config: `designDir`, `docsDir`, `specsDir`, the `paths` and `exclude` of `sources`, `ssot.root` and the globs of `ssot`, the source paths of `externalChecker`, `review.dir`, `review.claudeExecutable` and the prompt files. So a command gives the same result in every subdirectory.
- The paths of the command line are `--output` and `--emit`, for example.
- Code of your own that reads files (for example `verifyTests` without `basePath`) resolves its paths against the current directory.
- A folder is searched for `speckeeper.config.yaml`, `.yml`, `.json`, `.ts` and `.js`, in this order, and the first one found is used.
<!--@embedoc:end-->

### LLM-Powered Commands

<!--@embedoc:command_table ids="CMD-AUDIT-REQ,CMD-PROPOSE-TRACE,CMD-EXPLAIN-IMPACT,CMD-PROPOSE-AC,CMD-REVIEW,CMD-REVIEW-INGEST,CMD-REVIEW-REBASELINE"-->
| Command | Description |
| --- | --- |
| `speckeeper audit-requirements` | Semantic requirement quality audit via LLM (verifiability, ambiguity, granularity, terminology, design-mixing) |
| `speckeeper propose-trace-links` | Propose candidate traceability links between specs with confidence scores and rationale |
| `speckeeper explain-impact` | Translate impact analysis JSON (from stdin) into human-readable explanation for PM/executive audiences |
| `speckeeper propose-acceptance-criteria [specIds]` | Propose testable acceptance criteria in Given/When/Then format for specified specs |
| `speckeeper review` | Judge the declared review checks per target with an LLM and record the judgments; only targets whose record is missing or stale are judged |
| `speckeeper review ingest <dir>` | Record externally produced review results whose packet hash is current |
| `speckeeper review rebaseline` | Accept stale records as current without calling the LLM, keeping their findings and recording the reason |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-204"-->
- The LLM commands do not replace the deterministic gates. They are a semantic review on top of `lint`, `check` and `impact`.
- `audit-requirements` and `explain-impact` change no file and no state.
- The `propose-*` commands write proposals. Review them before use.
- `audit-requirements`, `propose-acceptance-criteria` and `explain-impact` have their whole input in the prompt and run without tools. `propose-trace-links` reads the external artifacts with `Read`, `Glob` and `Grep`.
- `explain-impact` takes the JSON of `impact` from stdin.
- `review` keeps a record of each judgment: see [Per-Spec LLM Review](#per-spec-llm-review).
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-205"-->
**Common LLM options:**

- The LLM commands need `@aaac/runtime` (an optional peer dependency) and the key of the adapter.
- `--show-prompt` prints the prompt without calling the LLM.
- `--log-file <path>` / `-l` writes a structured progress log to a file (not in `review`).

```bash
# Audit requirement quality
npx speckeeper audit-requirements --adapter openai

# Propose traceability links
npx speckeeper propose-trace-links --adapter claude

# Explain impact analysis for a PR comment
npx speckeeper impact FR-001 --format json | npx speckeeper explain-impact --adapter openai
```
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/quick-start/commands.sh" region="prompt"-->
```bash
# Inspect the prompt without calling the LLM
npx speckeeper audit-requirements --show-prompt
```
<!--@embedoc:end-->

### Utility Commands

<!--@embedoc:command_table ids="CMD-EXTRACT,CMD-AGENTS"-->
| Command | Description |
| --- | --- |
| `speckeeper extract [commands]` | Extract the contract specification for this CLI tool |
| `speckeeper agents` | Output the full resolved agent DSL as structured data |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-206"-->
- `extract` prints the CLI contract (YAML or JSON) of the commands that you name, or of all commands with `--all`.
- `agents` prints the agent definitions with `--format json` or `--format yaml`.
<!--@embedoc:end-->

### SSOT Contracts Commands

<!--@embedoc:ssot_text id="README-211"-->
The `ssot` commands read the Contracts and Instances of `ssot.config.yaml` under `--root` (default: the current directory) at run time. They take the options, exit codes and JSON output of the [`ssot-contracts`](https://www.npmjs.com/package/ssot-contracts) commands of the same name: a command line of `ssot-contracts <command>` runs as `speckeeper ssot <command>`.
<!--@embedoc:end-->

<!--@embedoc:command_table ids="CMD-SSOT-VALIDATE,CMD-SSOT-GENERATE,CMD-SSOT-RESOLVE,CMD-SSOT-IMPACT"-->
| Command | Description |
| --- | --- |
| `speckeeper ssot validate` | Validate every Instance of ssot.config.yaml against its resolved Schema and all invariants |
| `speckeeper ssot generate` | Run the Renderer Contracts of ssot.config.yaml and write the generated files |
| `speckeeper ssot resolve` | Print the resolved Contract of one SSOT Contract, or the composed documents of one Instance file, as JSON |
| `speckeeper ssot impact` | List the Instances affected by a change of one Instance, following Relations in reverse |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-212"-->
- `ssot validate` exits 1 on a violation of severity error, and with `--strict` also of severity warning.
- `ssot generate --check` reports drift with exit 1 and writes nothing.
- `ssot resolve` takes `--contract` for the resolved Contract, or `--instance` for the composed documents of an Instance file.
- `ssot impact` takes `--target <contract id>:<instance id>`.

The same engine is a library:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/library/validate.mjs" region="validate"-->
```javascript
import { directorySource, validate } from 'speckeeper/ssot';

const report = await validate(directorySource('.'), {});
if (!report.valid) console.log(report.violations);
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-213"-->
`speckeeper/ssot` exports these functions and classes, and their types. A source made by another copy of `ssot-contracts` does not work with them: make the sources with `speckeeper/ssot`.
<!--@embedoc:end-->

<!--@embedoc:module_exports file="src/ssot/index.ts"-->
| Export | Description |
| --- | --- |
| `checkValue` | The check of one value against the Contract `options.contract` (`<id>` or `<id>@<version>`) of `source`, with the value that it judged: the check of a module that `compileBehaviors` writes with `validators` (`checkValue`, docs/api.md), with the Behaviors of the Contract loaded as `validate` loads them (`runtime.behaviors`, else generated now). |
| `directorySource` | The files below the directory `root` of the disk. |
| `generate` | Runs the bindings of `generate` in `ssot.config.yaml` (docs/render.md) and writes the output files, or with `check` reports the drift, or with `content` reports the drift as `check` does and returns the generated content of each file. |
| `helperOperations` | The function that runs the operations that the `helpers` of the Renderer Contracts `renderers` declare, for a Render Runtime that the caller creates (`createRenderRuntime({ operations })` of `ssot-contracts/render`): the Contracts of `source` are resolved and the Behaviors of the operations are loaded now (`prepareOperations`). `generate` does the same for the Renderer Contracts of its bindings. |
| `impact` | The Instances that reference `target` directly or transitively, following the Relations in reverse (spec-draft 6.2). |
| `loadInstances` | The Instances bound by the configuration of `source` (`ssot.config.yaml`, or the configuration the source holds), composed. |
| `memorySource` | The files given as values. |
| `originOf` | Where the value at `pointer` of the composed document of an Instance was written, when that is not the same position of the Instance file: the origin of the longest prefix of `pointer` that the Instance has, or `undefined` when that origin is that prefix in `location` itself (an Instance that is not composed always gives `undefined`). |
| `ResolveError` | An input error or resolution error. |
| `resolveInstance` | The documents of the Instance file `options.instance` (a path relative to the root directory, selected by a binding; either spelling for a source whose root is the root of the file system) after composition, and the files they were composed from. |
| `validate` | Validates every Instance bound by the configuration of `source` against the resolved Schema of its Contract (spec-draft 3, 5.4), and checks that each has an ID that is unique within its family of Contracts (the Contracts that share a root ancestor). |
<!--@embedoc:end-->

### Check YAML requirements with `check` and `impact`

<!--@embedoc:ssot_text id="README-301"-->
Requirements bound in `ssot.config.yaml` are checked against the annotations of the code and the tests (`@implements`, `@verifies`) and against the test results. The Contracts that the package ships are in `node_modules/speckeeper/ssot/standard`.

**1. Name the Instance files and their Contracts in `ssot.config.yaml`.**
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/ssot.config.yaml" region="config"-->
```yaml
# ssot.config.yaml
contracts: [node_modules/speckeeper/ssot/standard]
instances:
  - files: [ssot/requirements.yaml]
    contract: speckeeper.functional-requirement@1.0.0
    compose: { defaults: true }    # level can be left out, as it is fixed for each kind
  - files: [ssot/design.yaml]
    contract: speckeeper.design-item@1.0.0
  - files: [ssot/explanations.yaml]
    contract: speckeeper.explanation@1.0.0
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-302"-->
**2. Write the requirements in YAML.**

- A requirement (functional, non-functional or constraint) has at least one record of the person who decided it (`kind: decision`) in `basis`.
- `confirmation` is the state of the confirmation. Set it to `confirmed` after the person who decides has read the text.
- A field that is not declared is an error. A relation field without a value (such as `dependsOnTargets`) can be left out.
- `derived: true` marks a requirement that does not come from a purpose (a use case). Write the reason in `derivedRationale`. With `requireUsecase: true` in the config, only a requirement that names a use case in `satisfiesTargets`, or a `derived` requirement with a reason, is accepted, and the summary lists the `derived` requirements.
- `excludesTargets` holds the IDs of the requirements that cannot hold at the same time (writing it on one side is enough). The check fails when both are `confirmed`. Design items and decisions can have it too: there the check fails when the languages and databases of their `appliesTo` overlap.
- `relationFindings` holds the result of reading the text of the requirement against that of another. A `finding: contradiction` fails until `resolution` says how it was resolved. `finding: none` records the decision that there is no relation. A reader or an agent finds the contradictions: `check` does not read the texts.

  ```yaml
  relationFindings:
    - target: FR-002
      finding: contradiction
      note: The limit is 10 in FR-002 and 100 in this requirement.
      resolution: Changed FR-002 to 100.      # check fails until this is written
  ```
- `acceptsInput: true` marks a requirement that takes input from outside. Such a requirement needs at least one acceptance criterion for input that is not normal (`kind: robust`).
- `rigor` names the level of strictness of its verification, one of `rigor` in the `ssot` settings.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/ssot/requirements.yaml" region="requirement"-->
```yaml
# ssot/requirements.yaml
id: FR-001
name: Calculate the total of an order
description: The total amount of an order can be calculated from its lines.
type: functional
priority: must
confirmation: confirmed            # unconfirmed or confirmed
basis:
  - kind: decision                 # a record of the person who decided; at least one is needed
    ref: "Meeting 2026-04-01"
    note: The decision to calculate the total
acceptanceCriteria:
  - { id: FR-001-01, description: The total is the sum of the prices of the lines., verificationMethod: test }
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-303"-->
**3. Add `ssot`, and the `sources` whose annotations are read, to `speckeeper.config.yaml`.**
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/requirements.config.yaml" region="config"-->
```yaml
# speckeeper.config.yaml
ssot:
  root: .                          # the folder of ssot.config.yaml
  results: [build/results.json]    # optional: JUnit XML, the JSON of Vitest or Jest, or go test -json
sources:
  - { type: annotation, paths: ['src/**/*.ts'], relation: implements }
  - { type: annotation, paths: ['test/**/*.ts'], relation: verifiedBy }
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-304"-->
`check` gives these results:

- The line of a failure shows, after the ID of the item, a code for the kind of failure (such as `SOURCE-003`). A code means the same kind of failure in every version.
- An annotation with an ID that does not exist, an ID that two items have, and a result file that is not found or cannot be read are failures.
- A requirement without an implementation, without a test, or with a failed or skipped test is a failure. With `results`, a requirement without a test result is a failure too.
- A requirement whose acceptance criteria are all verified otherwise than by a test needs no test and no result (see [Acceptance criteria verified otherwise than by a test](#acceptance-criteria-verified-otherwise-than-by-a-test)).
- With `coverage`, the same gap is reported only once, as a failure of the coverage.

The summary shows, of all requirements, the number and the ratio of those with code and of those with a test. Ratios are cut off, so 100% appears only when all are there. A requirement verified otherwise than by a test is not counted as one with a test; the number of these is shown apart.

An annotation of the code or a test is linked to a requirement by the ID of the requirement or of its acceptance criterion, and also by the ID of a design item or a decision that satisfies the requirement. Only for a requirement verified otherwise than by a test, a test counts only when it names the ID of the requirement or of its acceptance criterion directly.

A test result is linked to a requirement by the ID in the title of the test or in the name of its function: the ID of the requirement, of a design item or a decision that satisfies it, or of an acceptance criterion of one of these (see [Matching tests in other languages](#matching-tests-in-other-languages)). With `fragments`, the IDs in the titles are not used: the results linked to the tests with `@verifies` decide (see [How test results are linked to tests](#how-test-results-are-linked-to-tests)).

When a source of annotations has `contentPatterns` or its own `scanner`, IDs that do not exist are not looked for.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-352"-->
The JSON of `check --format json` holds the verdict on each requirement (`met`, `partial` or `none`), the counts and the ratios, and the code and the place of each failure.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-353"-->
`impact <ID>` prints the affected requirements and the places of the annotations. With `fragments`, a place in the code or the name of a test finds the linked requirements too.

```bash
npx speckeeper impact src/order/total.ts:12   # the requirements that the code of this line is linked to
npx speckeeper impact TestTotal               # the title of a test (its outermost describe or it), or the name of its function
```
<!--@embedoc:end-->

### Link code and tests to design items, fragment by fragment

<!--@embedoc:ssot_text id="README-311"-->
With `ssot.fragments`, `check` reads the sources by declaration, method and test (fragments), and every fragment has to be linked to a design item or a requirement. The links run in this direction:

```
fragment of code ──@implements──► design item ──satisfiesTargets──► requirement
fragment of test ──@verifies────► design item, requirement or acceptance criterion
```

A design item is an Instance of its own kind (`speckeeper.design-item`), apart from the requirements. `appliesTo.languages` names the languages that carry out its commitment (`ts`, `go`, `rust`, `shell`, `python`, `php`, `swift`, `c`), `file` (a file without declarations) or `doc` (a document).
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/ssot/design.yaml" region="design"-->
```yaml
# ssot/design.yaml
id: DS-1
title: The function that calculates the total
statement: total takes a list of the prices of the lines and returns their sum.
derivedFrom: requirement
satisfiesTargets: [FR-001]
appliesTo: { languages: [ts] }
```
<!--@embedoc:end-->

#### Writing annotations

<!--@embedoc:ssot_text id="README-312"-->
Write an annotation in a line comment (`//`, `#`) directly before the fragment. With a blank line between them, it is not linked to the fragment.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/src/orders.ts" region="implements"-->
```typescript
// src/orders.ts

/** The sum of the prices of the lines */
// @implements DS-1
export function total(prices: number[]): number {
  return prices.reduce((sum, price) => sum + price, 0);
}
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-313"-->
Annotations in JSDoc, PHPDoc, `///` and docstrings, and in `/* */` comments, are not read: writing one there is a failure. With a JSDoc, write the annotation in a comment on the next line. This is **wrong**:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/misplaced.ts" region="misplaced"-->
```typescript
/**
 * The sum of the prices of the lines
 * @implements DS-1
 */
export function total(prices: number[]): number {
  return prices.reduce((sum, price) => sum + price, 0);
}
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-314"-->
In a test file, write `@verifies` before the outermost `describe`, `it` or `test` (in other languages, before the test function). When the language of the test file differs from the language of the code that it verifies, write the language in parentheses, as in `@verifies(go)`.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/test/orders.test-source.ts" region="verifies"-->
```typescript
// test/orders.test.ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { total } from '../src/orders';

// @verifies DS-1, FR-001-01
describe('FR-001 the total of an order', () => {
  it('returns the sum of the prices of the lines', () => {
    expect(total([100, 250])).toBe(350);
  });
});

// A TypeScript test that verifies Go code names the language in parentheses
// @verifies(go) DS-2, FR-001-01
it('has the function in Go', () => {
  expect(readFileSync('src/orders.go', 'utf-8')).toContain('func Total(prices []int) int');
});
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-315"-->
| Rule | Content |
|---|---|
| List of IDs | Separated by spaces or commas (`@implements DS-1, DS-2`). A word that is no ID is a failure. |
| What `@implements` names | A design item, a decision (`speckeeper.decision`) or a requirement |
| What `@verifies` names | The three above, and an acceptance criterion of a requirement or a design item (`FR-001-01`) |
| `(language)` | Only for `@verifies`, written without a space. |
| Fragments without an annotation | An import, a re-export, and a helper function in a test file (it is linked to the IDs of the tests of its file) |
| Calls of shared tests | A call of a function that holds tests (`suite(make)`) counts as a test when `@verifies` is on the line before it. |

Link a file without declarations (a CI workflow, a Dockerfile, ...) with `# @implements` in its file header, or with the `items` of a line of `files` in the config.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/.github/workflows/check.yml" region="implements"-->
```yaml
# .github/workflows/check.yml
# @implements DS-3
name: Check
on: pull_request
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npx vitest run --reporter=json --outputFile=build/results.json
      - run: npx speckeeper check
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-316"-->
Link a document (`doc`) with a comment of one line. The `id` of an embed marker (`ssot_text`) also counts as an ID that the document implements.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/docs/guide.md" region="implements"-->
```markdown
<!-- @implements DS-4 -->
```
<!--@embedoc:end-->

#### The `ssot` settings

<!--@embedoc:ssot_text id="README-321"-->
This example uses the main checks. The table below it has every field.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/speckeeper.config.yaml" region="config"-->
```yaml
# speckeeper.config.yaml
ssot:
  results:
    - { file: build/results.json, tests: ['test/**/*.test.ts'] }
  fragments:                       # sources read by declaration, method and test
    - sources: ['src/**', 'embeds/**']
      tests: ['test/**/*.test.ts']
  files:                           # files without declarations (YAML, Dockerfile, CI workflows, ...)
    - { files: ['.github/workflows/*.yml'], items: [DS-3] }
    - { files: ['embedoc.config.yaml'], items: [DS-4] }
  docs: ['docs/**/*.md']           # documents whose text is written by embedoc only
  values: true
  coverage:
    mode: results                  # markers: counted by annotations / results: counted by passed results
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-322"-->
These are the fields of `ssot`. Their descriptions are generated from the comments of the types.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="CONFIG-1"-->
Every command that reads the speckeeper config (YAML, JSON, TypeScript or JavaScript) fails for a field that is not known, at the top of the config and in `ssot`, `sources`, `coverage`, `lint` and `review`, and for a value of another form than its field takes in these five. So does a source whose `type` is no built-in one and that has no `scanner`. The failure gives the place of each mistake (such as `ssot.fragments[0]`), the name of the field and the right name, or the names of all the fields there when none is near to it. It has no value of the config, which may be secret, only the kind of the value or what can be written. Fields of your own at the top of the config fail too, and a field that had no effect and was removed is told to be deleted. The code in the config (the models, the specs, the scanners, and the context providers and outputs of a review) is not looked into. Every field that can be written has an effect, but for two: `projectName` and `version`, which `speckeeper init` writes, are labels for the reader, and no check uses them. One mistake is not found: a `speckeeper.config.js` that exports nothing, in a package without `"type": "module"`, is the same as an empty config, so make sure that it has `export default`.
<!--@embedoc:end-->

<!--@embedoc:type_fields file="src/core/ssot-specs.ts" type="SsotSettings"-->
| Field | Type | Description |
| --- | --- | --- |
| `root` | `string` | The folder of ssot.config.yaml, relative to the folder of the speckeeper config (default: that folder) |
| `results` | `(string \| TestResultFiles)[]` | Test result files (JUnit XML, the JSON of Vitest and Jest, or the output of `go test -json`): paths or globs relative to the folder of the speckeeper config. An entry may also name the globs of the test files that its result file covers (`{ file, tests }`); its `file` is read as a path or glob of the string form. |
| `fragments` | `FragmentGlobs[]` | The sources read fragment by fragment (the language of a file by its extension, or without one by its `#!` line). With this field every file that git tracks, of source code (also of a language that is not read) or of a kind without declarations, has to be in a glob of `fragments`, `files`, `generated`, `vendored`, `testSupport` or `testData` (the files of the SSOT itself aside). The other files are counted in the summary of `check` (`Not checked`). |
| `files` | `ItemFileGlobs[]` | Files without declarations counted as one fragment each (not files of a fragment language) |
| `generated` | `ItemFileGlobs[]` | Generated files: each has the mark of a generated file (`generated` and `do not edit` on one of its first 10 lines), is an output of `generate` of ssot.config.yaml, or is listed with its sha256 in the registry of the output of `ssot-contracts compile-behaviors` |
| `vendored` | `ItemFileGlobs[]` | Files taken from outside |
| `testSupport` | `ItemFileGlobs[]` | Test files of the test tools (a benchmark tool, a test of the environment): their tests are read fragment by fragment and need `@verifies` as the tests of `fragments` do; what is no test unit (a function or a preparation of the tools, or a whole file of a language that is not read) belongs to the IDs of the line. A file that the globs of `tests` select too is a file of `testSupport` |
| `testData` | `ItemFileGlobs[]` | Files that the tests read (the expected outputs), which cannot hold an annotation at their heads |
| `requireRequirementTrace` | `true \| { enforce: false; reason: string }` | An implementation fragment has to reach a requirement: the design item that its `@implements` names (or the decision that it names, or the design item that the decision refines) satisfies a requirement. A fragment that reaches a design item that satisfies no requirement fails, and so does a file of `files` whose items reach none (an external item, an explanation), a test whose `@verifies` reach none, a file of `testSupport` with helpers and a generated file whose items reach none, and a line of `vendored` or `testData` whose items reach none (once for all its files; an external item reaches none, so its line names a requirement or a design item too), also without this field (`true` says the same). `{ enforce: false, reason }` only counts them: the first line of the summary then gives the reason and their number. |
| `values` | `boolean` | The values of the design items and decisions (their field `values`): two values of one `subject` and `property` whose `language` and `dialect` overlap (a field left out is every language or dialect) are the same value, the name of an error (`property: error`) is written in the text of a fragment whose `@implements` names the item, and a value with `inCode: true` is a literal of such a fragment in each language of the value or of its item |
| `docs` | `string[]` | Globs (relative to the folder of the speckeeper config) of the Markdown documents whose text is written by embedoc only: a line outside its marker blocks that is not a heading, blank or an implementation mark (`@implements` in an HTML comment) fails, and so does a block of `ssot_text` whose text is not the one of the SSOT. The generated files and the front matter are not read. A pattern that begins with `!` takes the documents that it matches out, as in the globs of the other roles. |
| `requireUsecase` | `boolean` | Each requirement names a use case (`speckeeper.usecase`) in its `satisfiesTargets`, or is `derived` and says why in its `derivedRationale` |
| `coverage` | `CoverageSettings` | The coverage by language: each design item, decision and requirement has, in each language it applies to, an implementation fragment and a test, and each acceptance criterion verified by test has a test. Without it, the coverage is not counted. |
| `verification` | `VerificationSettings & { level: VerificationLevel }` | Each requirement conforms: there is evidence (`evidence` of `review.dir`) of an audit of what it is now, with its design, its code, its tests and what it rests on, and its tests have passed in that state. `level` is what the signature of the evidence of an audit has to be, and `policy` what each kind of change asks for. speckeeper checks no signature yet, so every requirement fails at `signed` and `audited` today. The ID `verification` is no ID of a check of `review` then. Without the field, no evidence is read |
| `rigor` | `Record<string, RigorSettings>` | The levels of strictness that a requirement may name (`rigor`), by the names that the project gives them. It needs `verification` |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-324"-->
**The fields of a line of `fragments` (`FragmentGlobs`)**
<!--@embedoc:end-->

<!--@embedoc:type_fields file="src/core/ssot-specs.ts" type="FragmentGlobs"-->
| Field | Type | Description |
| --- | --- | --- |
| `sources` | `string[]` | The files whose fragments are implementations: each fragment names what it implements with `@implements <ID>` |
| `tests` | `string[]` | The test files: each test names what it verifies with `@verifies <ID>` (Rust tells its tests by `#[test]` and `#[cfg(test)]`) |
| `targets` | `FragmentLanguage[]` | The languages that the fragments of these globs count for (a project that generates the code of other languages); kept for the coverage |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-325"-->
**The fields of a line of `files`, `generated`, `vendored`, `testSupport` and `testData` (`ItemFileGlobs`)**

Write the globs of the files in `files`, and the IDs of the items that these files belong to in `items`.

The files of the SSOT itself (`ssot.config.yaml`, the Instances, the Contracts) count in no role. Only when a Contract carries out the commitment of a design item, write the path of the Contract or schema file as it is in a line of `files`: it then counts as the implementation of that design item (language `file`). A file that a glob selects does not count.
<!--@embedoc:end-->

<!--@embedoc:type_fields file="src/core/ssot-specs.ts" type="ItemFileGlobs"-->
| Field | Type | Description |
| --- | --- | --- |
| `files` (required) | `string[]` | The globs of the files of the line, relative to the folder of the speckeeper config |
| `items` (required) | `string[]` | The IDs of the Instances (at least one) |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-326"-->
**The fields of a line of `results` that names the test files (`TestResultFiles`)**
<!--@embedoc:end-->

<!--@embedoc:type_fields file="src/core/ssot-specs.ts" type="TestResultFiles"-->
| Field | Type | Description |
| --- | --- | --- |
| `file` (required) | `string` | The result file: a path or glob relative to the folder of the speckeeper config |
| `tests` (required) | `string[]` | Globs of the test files whose results the file holds |
| `testedCommit` | `string` | The path of a file that the run of the tests wrote beside the results, with one line: the full hash of the commit (`git rev-parse HEAD`). The results count only when that commit is HEAD and the working tree has no change that is not committed (the result files aside); else they count as no result, and the check fails with the reason. Without the field, results of any commit count |
| `testedArtifact` | `{ sha256: string; file: string }` | As `testedCommit`, for tests that run against an artifact (a device, an image): `file` is the path of the artifact and `sha256` that of the file beside the results with its hash, as `sha256sum` writes it. The results count only when the artifact that is there has that hash; the commit and the working tree are not looked at |
| `testedState` | `string` | The path of a file with the output of `check --format json` that the job of the tests wrote before it ran them: the state of each requirement at that time. The results then count for the requirements whose state is the same now, whatever the commit is, and for no other. It needs `verification`. An entry has either `testedState` or `testedCommit` |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-327"-->
**The fields of `coverage` (`CoverageSettings`)**
<!--@embedoc:end-->

<!--@embedoc:type_fields file="src/core/ssot-specs.ts" type="CoverageSettings"-->
| Field | Type | Description |
| --- | --- | --- |
| `mode` (required) | `'markers' \| 'results'` | `markers`: a test counts by its `@verifies`; `results`: only by its results in the files of `results`, each of which passed |
| `languageNames` | `Partial<Record<FragmentLanguage, string \| string[]>>` | The name, or the names, of each language in the names of the child tests of a test that runs once for each language (a test of a glob of `fragments` with `targets`): such a child counts for the language one of whose names is a run of the words of its name (`{ ts: ['ts', 'typescript-typed'], go: 'go', rust: ['cargo build'] }`; `ts` is not a word of `tsx`) |
| `criteria` | `'error' \| 'count'` | The coverage of the acceptance criteria verified by test, which is a check apart from the coverage of the items: `error` (the default) fails a criterion without a test in a language of its item; `count` only counts them. With either, the line of each kind of item counts the items that are covered and still have criteria without a test. |
| `evidence` | `'error' \| 'count'` | The records of the acceptance criteria verified otherwise than by a test (review, demo, inspection, analysis): `error` fails a criterion without the record (`evidence`) that its method, or each of its methods, asks for; `count` (the default) only counts them |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-323"-->
The role of a glob is decided as follows.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="TRACE-11"-->
When ssot has the field fragments, check fails, with the file, for each file that git tracks and that is source code (a file of a fragment language or of another language, told by its extension, its name, or, without an extension, its `#!` line or its permission to run; FRAG-1) or of a kind without declarations (YAML, plist, Dockerfile, Containerfile and the workflows of CI), and that is in no glob of fragments, files, generated, vendored, testSupport or testData. For a file of a language that is no fragment language, it says what told the language (the extension, the name of the file, the name of the interpreter or the permission to run) and to put the file in a role such as files or vendored. A document of the globs of docs (but no file of a fragment language or of a kind without declarations) does not fail, as the check of docs reads it. A file that is not known to be source code does not fail and is counted in the summary (TRACE-23). The files of the SSOT itself (the Instances, ssot.config.yaml, the speckeeper config, the Contracts and schemas, and the renderers of generate) are left out.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="TRACE-13"-->
A file of the globs of generated of ssot is tied to the IDs of items of its line and left out of the check of the fragments. This holds only for a file that has `generated` and `do not edit` on one of its first 10 lines (upper or lower case), an output of generate of ssot.config.yaml, or a file that the registry of ssot-contracts compile-behaviors lists with its sha256. check fails for a file that is none of these and for one whose content is not that of the sha256 of the registry.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="TRACE-21"-->
Of the globs of the roles of ssot, check fails for a file that two roles select (a file that both sources and tests select is of tests, and one that both tests and testSupport select is of testSupport, and these do not count here), for a glob that selects no file that git tracks, and for a glob of `!` that takes no file out of its list. A glob of `!` takes a file out of the role of its list only. It fails too when there is no fragment or no test at all.
<!--@embedoc:end-->

#### How coverage is counted

<!--@embedoc:ssot_text id="README-331"-->
With `ssot.coverage`, `check` counts for each item and each language whether there is an implementation and a test. An item that lacks one fails `check`.

| What is counted | When it is met |
|---|---|
| Design item, decision | In each language of its `appliesTo`, there is a fragment that names it with `@implements` and a test that names it with `@verifies` |
| Requirement | In each language of the design items that satisfy it, there is an implementation and a test. A requirement with neither a design item that satisfies it nor an implementation is a failure |
| Acceptance criterion (`verificationMethod: test`) | In each language of its item, there is a test that names its ID. With `criteria: count`, it is only counted, without failing |
| Item whose acceptance criteria are all verified otherwise than by a test | Only the implementation is required, not a test (see [Acceptance criteria verified otherwise than by a test](#acceptance-criteria-verified-otherwise-than-by-a-test)) |
| `file` and `doc` | Only the implementation is required (a file of the role `files`, a document of `docs`), not a test |

`mode` selects how the tests are counted:

- `markers`: the tests with `@verifies` are counted. The test results are not looked at.
- `results`: only the tests with results in the files of `results`, all of them passed, are counted. A test with nothing but skipped results and a test without a result are not counted.

Separate tests, one for each language, can meet one acceptance criterion. A test of an acceptance criterion also counts as a test of its item. Nothing is counted by the kind of database (`dialects`).
<!--@embedoc:end-->

#### Acceptance criteria verified otherwise than by a test

<!--@embedoc:ssot_text id="README-332"-->
An item needs no test when the `verificationMethod` of each of its acceptance criteria is `review`, `demo`, `inspection` or `analysis`. It still needs an implementation.

- `evidence` (optional) holds the record of the verification: paths of files of the repository, and IDs of other items of the SSOT.
- A path that git does not track, an ID that does not exist, and the ID of the item itself or of one of its acceptance criteria are failures.
- By default, a missing record is not a failure. The summary shows the items with a record and those without one, with their numbers and IDs. With `evidence: error` in `coverage`, an acceptance criterion without a record is a failure.
- An item with at least one acceptance criterion without a `verificationMethod`, and an item without acceptance criteria, need a test.

Write an acceptance criterion that is verified in more than one way with `verificationMethods` instead of `verificationMethod` and `evidence`. `all` asks for every method in the list, `any` for one of them. Each method has its own record.

```yaml
- id: DS-1-01
  description: Rejects input above the limit.
  verificationMethods:
    all:                               # with any, one of them is enough
      - { method: test }
      - { method: inspection, evidence: [docs/inspection.md] }
```

When `any` holds `test`, a test or the record of another method meets the criterion. With `verification` in the config, a test that is tied to the requirement still has to pass in the current state, even when a record meets the criterion. A criterion with neither is handled as an acceptance criterion without a test, by the value of `criteria`.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot-coverage/ssot/design.yaml" region="evidence"-->
```yaml
# ssot/design.yaml
id: DS-3
title: The color of the displayed amount
statement: The color of the displayed amount can be told from the background.
derivedFrom: requirement
satisfiesTargets: [FR-001]
appliesTo: { languages: [ts] }
acceptanceCriteria:
  - id: DS-3-01
    description: On the screen, the characters of the amount can be told from the background.
    verificationMethod: inspection        # test, review, demo, inspection or analysis
    evidence: [docs/inspection-color.md]  # optional: files with the record of the verification, or IDs of other items of the SSOT
```
<!--@embedoc:end-->

#### Reading the coverage summary

<!--@embedoc:ssot_text id="README-333"-->
The summary of `check` counts each item in exactly one of the states below. This is a part of the summary of the project with the examples above.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/outputs.md" region="verification" fence="none"-->
```bash
$ npx speckeeper check

  Coverage mode: results (a test counts when its results all passed)
  Coverage of design items: ts 1/2 (verified without a test: DS-3), go 1/1, rust 1/1
  Verification of design items: by a test with a passed result 2 (DS-1, DS-2), otherwise with a record 1 (DS-3); not yet: with a failed or skipped result 0, with a test and no result 0, without a test 0, without a record 0
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-334"-->
| Words of the summary | Meaning |
|---|---|
| `by a test with a passed result` | Verified by a test whose results passed (`by a test` in `mode: markers`) |
| `otherwise with a record` | Verified otherwise than by a test, with a record for every acceptance criterion |
| `with a failed or skipped result` | A result failed or was skipped (only in `mode: results`) |
| `with a test and no result` | There is a test with `@verifies`, but no result is linked to it (only in `mode: results`) |
| `without a test` | There is no test |
| `without a record` | A method other than a test lacks the record that it needs |
<!--@embedoc:end-->

#### How test results are linked to tests

<!--@embedoc:ssot_text id="README-335"-->
With `fragments` and `results`, a result is linked to a test by the test file and the name of the outermost test. This link also decides the results of each requirement (no result, failed or skipped), in every `mode` and without `coverage`. Only `mode: results` counts them for the coverage.

`check` fails when a test with `@verifies` has a result that failed or was skipped, whatever another test, a record, the `mode` or the reach to a requirement says. For a test whose results are split by language, every language that the item applies to is looked at (even with `@verifies(ts)`, a failure in Go fails the check when the item also applies to Go). The failure of one test is reported once, with the name of the test and the IDs.

The test file is taken from the `file` of the result, or from the name of the `testsuite` in JUnit XML (only when it equals `classname`: Vitest, bats). The file of that name is looked for in the globs of `tests` of `results`. With neither, all files of these globs are searched.

A result that fits both a longer and a shorter title is linked to the longer one. A result that fits two tests of the same length is a failure, as nothing tells which test it is of.

`check` fails when even one failed result is linked to no test. This includes the failure of a test outside the files of `fragments`. Passed and skipped results that are linked to no test are only counted. A test that passed on a rerun is a failure too while the line of its earlier failure remains, so give `results` only the final results. Keep the results of samples that fail on purpose out of the globs of `results`.

A failure outside the tests (an exception in `afterAll`, `TestMain` of Go, ...) fails `check` as a failure that is linked to no test. When the results show only the failure of a file or a package, none of its tests counts as passed. A test whose title is not fixed is linked as follows:

- **`it.each`, `it.for`**: the places of the values in the title (`%i`, `$name`, ...) fit any string, and every result that fits is linked.
- **Calls of shared tests** (a call of a function that holds tests): every result of the same file that is linked to no other test is linked. The results need the path of the test file.
- With even one failed or skipped result, the test does not count as passed.
- A call of shared tests, and an `it.each` whose title holds only values (such as `'%s'`), are failures when the same file has a test whose title is no string or a test in a loop, as nothing tells which test a result is of. Put fixed text into the title, or split the file.
- No result can be linked to a test whose title is no string, such as `it(title, …)`, or to a test inside an outermost loop, `if`, `const` or `await`. In a file with such a test that has `@verifies`, `check` fails even for one skipped result that is linked to no test. Write the title as a string and the test at the outermost level. When the check fails for skipped results that do not show their test file, as those of pytest, write these results in `results` in the form `{ file, tests }`, and list in `tests` the globs of the tests that the results are of.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot-coverage/test/total.test-source.ts" region="results"-->
```typescript
// test/total.test.ts
import { expect, it } from 'vitest';
import { total } from '../src/total';
import { totalSuite } from './total-suite';

// A call of a function that holds tests: the results of this file that are linked to no other test are linked to it
// @verifies DS-2
totalSuite(total);

// it.each: every result whose title fits is linked, whatever strings are in the places of the values
// @verifies FR-001-01
it.each([
  { prices: [100], sum: 100 },
  { prices: [100, 250], sum: 350 },
])('$prices add up to $sum', ({ prices, sum }) => {
  expect(total(prices)).toBe(sum);
});
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-336"-->
A script without test functions counts as one test, the whole file, when its file header has `@verifies`.

- Every result whose `file` attribute of the `testcase` in JUnit XML is the path of this file is linked.
- When one script verifies several languages, list them in the `targets` of its glob.
- With the names of the languages in the names of the results written in `languageNames`, the results are split by language: a failure in Rust is none in Go. Without it, one failure is a failure in every language.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot-coverage/scripts/check-total.sh" region="script"-->
```bash
#!/bin/sh
# scripts/check-total.sh
# @verifies DS-1, FR-001-01

# Writes the name of the language in the name of the result, and the path of this file in the file attribute
result() {
  if grep -q "$3" "$2"; then failure=''; else failure='<failure/>'; fi
  echo "<testcase name=\"$1 total\" file=\"scripts/check-total.sh\">$failure</testcase>"
}

mkdir -p build
{
  echo '<testsuites><testsuite name="total">'
  result go src/total.go 'func Total('
  result rust src/total.rs 'fn total('
  echo '</testsuite></testsuites>'
} > build/script.xml
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-337"-->
These settings use the two examples above.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot-coverage/speckeeper.config.yaml" region="config"-->
```yaml
# speckeeper.config.yaml
ssot:
  results:
    - { file: build/vitest.json, tests: ['test/**/*.test.ts'] }
    - { file: build/script.xml, tests: ['scripts/*.sh'] }
  fragments:
    - sources: ['src/**']
      tests: ['test/**/*.test.ts']
    - tests: ['scripts/*.sh']      # one script verifies Go and Rust
      targets: [go, rust]
  testSupport:
    - { files: ['test/total-suite.ts'], items: [DS-2] }
  coverage:
    mode: results
    languageNames: { go: go, rust: rust }  # the names of the languages in the names of the results
```
<!--@embedoc:end-->

#### Count only the results of the current commit

<!--@embedoc:ssot_text id="README-344"-->
When a result file of an earlier commit is left, results that did not verify the current code are counted too. With `testedCommit` in a line of `results`, only the results of the current commit (`HEAD`) are counted. In the job of the tests, write the hash of the commit as one line next to the results:

```bash
git rev-parse HEAD > build/results.commit
```

```yaml
results:
  - { file: build/results.json, tests: ['test/**/*.test.ts'], testedCommit: build/results.commit }
```

- Results of another commit, results without the file of the hash, and results while there are changes that are not committed are handled as if there were no result, and `check` fails with the reason.
- The failures inside old results are not listed one by one.
- For tests on a device or with an image, write `testedArtifact: { sha256: build/device.sha256, file: build/app.bin }`. Only the results are counted for which the hash in the `sha256` file (the output of `sha256sum build/app.bin > build/device.sha256`) equals that of the current `file`. The commit is not looked at.
<!--@embedoc:end-->

#### Find values that differ between the design and the code

<!--@embedoc:ssot_text id="README-345"-->
With `values: true`, the values in `values` of the design items and decisions are compared. Two items with different values for the same subject are a failure.

A value with `inCode: true` is also checked against the code: the code that names the item with `@implements` needs a constant with the same value, in each language. Changing only the value or only the code is a failure.

```yaml
values:
  - { subject: order.lines, property: max, value: 100, inCode: true }
```

- Numbers are compared by value, whatever their notation (`100`, `1_00`, `0x64`). A value in a comment does not count.
- Do not set `inCode` for these values. Correct code would fail too:
  - a value that the code computes, or reads from a config
  - a constant in the code of another item
  - a string that the code writes with an escape (`"a\tb"`)
  - a list or an object
- The files of `files` and the documents are not read for `inCode`. A value that is of these only (`language: file`, or an item whose `languages` are only `file` and `doc`) is a failure (`VALUES-005`). Leave `inCode` out there.
- When the same code has another constant of the same value, a difference is not found.
<!--@embedoc:end-->

#### Verify the requirements with evidence

<!--@embedoc:ssot_text id="README-346"-->
With `verification`, each requirement has to conform: an audit has approved what it is now, and its tests have passed in that state. What a requirement is now is its text with the design items that reach it, and the code and the tests that are linked to them. When one of these changes, the earlier audit and the earlier results of the tests no longer count, and `check` says what changed. Changes of white space and of comments (directives such as `//go:build` aside) do not count. A file that is linked by `items` is compared as a whole, comments included.

```yaml
ssot:
  verification: { level: recorded }
  results:
    - { file: build/results.json, tests: ['test/**'], testedState: build/state.json }
```

| Level | What an audit needs to count |
|---|---|
| `recorded` | No signature. The first line of the summary shows the number of audits without one |
| `signed` | A checked signature |
| `audited` | A checked signature with a key of nobody who made what was audited. Who made it is told by signed evidence too |

**Signatures cannot be checked yet.** Every audit counts as unsigned, so `signed` and `audited` always fail for now. Only `recorded` can be used. A pass in `recorded` means that somebody wrote an approval of the current content. It does not tell who.

```bash
npx speckeeper review --emit packets     # writes what to read, for each evidence that is missing. Take an empty folder each time, also to correct an answer
npx speckeeper review ingest packets     # takes the answers and writes the evidence
```

Read each packet in `packets/verification/`, fill in the form at its end, and write it to the path `result` that `packets/index.yaml` names. An answer is not accepted when the content changed after the packet was written, so `ingest` fails for answers that an earlier round left in the folder.

| Packet | When it is written | What you answer |
|---|---|---|
| `audit` | There is no approval of the current content | `approved`, or `returned` with a `note` |
| `impact` | Only what the requirement rests on changed since the approval | `unaffected`, or `reaudit` when a new audit is needed |
| `authored` | An approved requirement was changed or removed, or, with `audited`, nobody signed as its maker | The `reason` and the `basis` of the change. Without a change of an approved requirement neither is accepted |

- One change often asks for a judgment of many requirements. Those whose premises changed in the same way share one `impact` packet, and you can answer for several of them at once. At the end of the packet is a second form with the list of their IDs. Take out the requirements that need another answer, and write the form to `packets/verification/impact-<digits>.result.yaml`, the path that the packet names:

  ```yaml
  packetHash: sha256:...
  requirements:
    - FR-002
    - FR-003
  result: unaffected
  note: The message of the error changed, and neither requirement speaks of it.
  ```

  An ID that is not in the packet is an error, and nothing of the answer is taken. `ingest` names the requirements that were left out, and `check` still asks for them. There is no short form for all, such as `*`. An audit is always of one requirement.
- The `packetHash` of an `impact` packet is of the change alone, not of the text of the requirement. Take the answers in soon after you wrote the packets, and write the packets again after a change of a requirement: an old answer fits again when the same change comes back later.
- Each answer becomes a new file in `review/evidence/<ID of the requirement>/`, one for each requirement of an answer for several. Commit these files. No command changes or removes one, and a file that was changed by hand is a failure and does not count. The judgment is made anew by every `check` and is written nowhere.
- A `returned` audit and a `reaudit` hold until an approval names them in `answers`. The form of the next audit has the names filled in. A later approval alone does not settle them.
- A requirement that was changed after an approval, and one that was removed, fail until the reason and the basis are written, also when the new text is approved. A `basis` whose `ref` names only code (the files of `ssot.files` included), tests or generated files is not accepted, and neither is a folder that has only such files. A line after the path (`src/a.ts:3`), an absolute path and `file:` make no difference. A path among other words, a glob (`src/*.ts`), a list of lines (`src/a.ts:3,5`), a path with a version (`src/a.ts@abc123`) and a folder that has other files too are accepted: whoever audits the requirement has to read the basis.
- Whether a requirement became weaker is not judged. `priority`, `confirmation` and `type` of a requirement are not compared, and neither are the fields that explain it (`rationale`, `notes` and `basis`).
- With this setting, a check of `review` cannot have the ID `verification`.

`check` cannot tell that a file was removed. Without the approval of the current content, an audit is missing. But a removed `returned` audit no longer fails, and without the approvals of an earlier text the reason of the change is no longer asked for. Let the CI compare with the branch that is merged into:

```bash
test -z "$(git diff --name-only --diff-filter=DM "$BASE"...HEAD -- review/evidence)"
```
<!--@embedoc:end-->

##### Take the results of the tests with their state

<!--@embedoc:ssot_text id="README-349"-->
With `verification`, the results of the tests count for a requirement only when they were taken in its current state. Let the job write the state before it runs the tests, and name the file in `testedState`:

```bash
rm -f build/results.json                                        # leave no earlier result
npx speckeeper check --format json > build/state.json || true   # the state is written whether check passes or fails
npx vitest run --reporter=json --outputFile=build/results.json
```

- The results count for each requirement whose state is the same now, in another commit too. For the others, `check` says that their tests are to be run again, and what changed since the run.
- Without the first line, the results of an earlier run look like those of the current state when the test tool fails before it starts.
- With `testedCommit` instead, the results of the current commit count for every requirement. A line has one of the two.
- The results of a line without either are not counted for the verification, as nothing tells what they are of.
<!--@embedoc:end-->

##### What a change asks for

<!--@embedoc:ssot_text id="README-350"-->
`policy` decides what a change of each part asks for: a run of the tests (`test`), a new audit (`audit`), or a judgment of what the change means (`impact`). These are the values without it:

```yaml
verification:
  level: recorded
  policy:
    subject:     [test, audit]     # the requirement, its design, its code and its tests
    premises:    [test, impact]    # what these rest on
    data:        [test, impact]    # the files of testData
    environment: [test]            # the environment of the tests
    reading:     [test, impact]    # the way in which speckeeper reads the content, after an upgrade
```

With `rigor`, a requirement can ask for more or for less. The names and the values of the levels are yours. What a level does not say stays as in `verification`.

```yaml
rigor:
  strict: { verification: { policy: { premises: [test, audit], data: [test, audit] } } }
```

```yaml
id: FR-012
rigor: strict                      # in the requirement
```

- A requirement that names a level that is not in the settings fails.
- A change of these settings changes no evidence. Only the judgment is another. A change of `rigor` in a requirement is a change of the requirement.
- Every part needs `test`. `subject` takes no `impact`, and `environment` neither `audit` nor `impact`.

**The code that the linked code calls** is part of what a requirement rests on, in TypeScript and JavaScript. `check` finds it with the type checker of your `typescript`, across files and packages, and through interfaces and classes. When a function that is linked to nothing changes, each requirement whose code or tests reach it asks for its tests and for a judgment. The failure shows the way:

```text
✗ [FR-1] PROOF-003 The impact of a changed premise is to be judged: code changed since the approved state: …
    src/carry.ts:3 carry (changed) <- src/add.ts:4 add (DS-2) <- src/total.ts:4 total (DS-1) <- FR-1
```

- The way is there when the commit that the evidence names can be read, so fetch the history in the CI (`fetch-depth: 0`) and commit the evidence after the content that it is of.
- Where the code does not tell what it calls, a wider range is taken: every declaration of the name, a file, a folder or all files. Examples are a value of the type `any`, `import(name)`, `eval`, and a test that runs a build output (`dist/cli.js`). The summary counts these places, and `--verbose` lists each with its reason (`widened`). A text with the path of a folder takes in all of the folder (`src/${name}` all of `src`), also when nothing is read there. These places are neither counted nor listed. Types make the range narrower.
- **Expect a wide range in this version.** In this repository (61 requirements, and 4,460 units of code, which are the functions, the types, the tests and the heads of the files), each requirement with code rests on nearly all of the code: at least 3,700 units, and half of the requirements on 4,270 or more. A change of most files asks for the tests and a judgment of nearly every requirement. Making the range narrower without missing a change is the next step.
- Install the packages first (`npm ci`), or `check` fails: without them the types are unknown.
- **In Go, Rust, Python, PHP, shell, Swift and C, what the code calls is not read yet.** A requirement with a block of these languages rests on all files, so every change of a file asks for its tests and for a judgment. The summary names the languages. If this is too much for now, write `premises: [test]` in the policy. A later version that reads what a language calls gives the requirements with code of that language another state, so their verification has to be done again once.

A requirement also rests on the items that it or its design names in `dependsOnTargets`, `usesTargets`, `refinesTargets` and `includesTargets`, on its use cases, and on the files of `testData` that are linked to it. `tracesTargets` and `relatedToTargets` do not count, so write `dependsOnTargets` for what a change should reach.

**This version does not find these changes** of what a requirement rests on. Link the code to the requirement too when a change of it has to be seen:

- external packages and lock files, generators and their inputs, configuration files, snapshots, and the environment of the tests
- a file that is read by a path in a variable (`readFileSync(path)`), and a process whose command or script is in a variable (`spawnSync(command)`, `spawnSync('node', [script])`). The summary shows the number of these places. A file is found once it is listed under `testData`
- a file named by one bare word that a function of your own or of a package is given (`load('x.json')`, `execa('node', ['cli.mjs'])`). It is found when written as `'./x.json'`
- what a process runs that is started by a name (`npm run build`, `make`), or by one bare word in a command (`node cli.mjs` in one string)
- the files that the settings of a test tool name (`setupFiles` of vitest)
- a file outside the folder of the config that is imported (`../../shared/b`). The summary counts it with the paths in a variable
- in a requirement without a test: what `for…of`, `...x` or `` `${x}` `` calls on a value of an interface, and a function that is given for a parameter of a function type
- in a requirement without a test: a method that a function adds to the class that it is given (a mixin), when another class fits the interface too
- the methods of an instance in a public field of a class that goes to a package, when the class of the instance does not say `implements`
- a method whose name is in a constant (`{ [KEY]() {} }`), when it is called by its written name
- what a file does when it is loaded, when only types are imported from it by `import { type T }` and `verbatimModuleSyntax` is on
- the statements inside a `namespace`, and a getter that is only read when a file is loaded
- the callers of the linked code. A requirement that is linked to `requireAuth` does not change when `app.use(requireAuth)` is removed. Link the place that registers it as well, or a test that goes through it
- what a method calls in truth when a declaration of a package is wrong, or when a method is replaced while the program runs
- code outside functions and tests of the linked files, as far as it is in no linked block. The summary shows the number of these places
- a document that names an item with `<!-- @implements <ID> -->`. The summary shows the number of these documents
<!--@embedoc:end-->

#### Separate the roles that make from the roles that verify

<!--@embedoc:ssot_text id="README-347"-->
Write the roles, and the roles that one person must not hold together, with the shipped `speckeeper.role`, and add them to `instances` of `ssot.config.yaml` as `speckeeper.role@1.0.0`. With a role that has `signsAs`, `check` compares the keys of the signatures on the evidence of the requirements with the roles. No role and no pair is fixed. Copy only what you need from this example:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot-roles/ssot/roles.yaml" region="roles"-->
```yaml
# ssot/roles.yaml
id: ROLE-PLAN
name: Planning
description: Decides the scope and the order of the work.
heldBy: agent
---
id: ROLE-REQUIREMENT
name: Requirements
description: Writes the request as requirements.
heldBy: agent
signsAs: author
separatedFrom:
  - { target: ROLE-AUDIT, note: who looks at whether the tests of the requirement are enough }
---
id: ROLE-DESIGN
name: Design
description: Writes the design items that satisfy the requirements.
heldBy: agent
signsAs: author
---
id: ROLE-IMPLEMENTATION
name: Implementation
description: Writes the design items as code.
heldBy: agent
signsAs: author
separatedFrom:
  - { target: ROLE-AUDIT, note: who audits it }
  - { target: ROLE-TEST, note: who makes the tests from the requirements }
---
id: ROLE-TEST
name: Test
description: Makes the tests from the requirements.
heldBy: agent
signsAs: author
separatedFrom:
  - { target: ROLE-IMPLEMENTATION, note: the author of the implementation }
---
id: ROLE-AUDIT
name: Audit
description: Verifies the requirements, the tests and the code independently of who made them.
heldBy: agent
signsAs: audit
separatedFrom:
  - { target: ROLE-REQUIREMENT, note: who made the content }
  - { target: ROLE-IMPLEMENTATION, note: who made the content }
  - { target: ROLE-TEST, note: who made the content }
---
id: ROLE-UPDATE
name: Update of the records
description: Makes a requirement verified, as a pair with the signature of the audit.
heldBy: agent
signsAs: audit
separatedFrom:
  - { target: ROLE-REQUIREMENT, note: who made the content }
  - { target: ROLE-IMPLEMENTATION, note: who made the content }
  - { target: ROLE-TEST, note: who made the content }
---
id: ROLE-CONFIGURATION
name: Configuration management
description: Manages the versions and the changes.
heldBy: agent
---
id: ROLE-QUALITY
name: Quality assurance
description: Looks at whether the agreed procedures were kept.
heldBy: agent
---
id: ROLE-RELEASE
name: Release approval
description: Decides whether a release can be published.
heldBy: human
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-348"-->
- `heldBy: human` is a role that only a person holds.
- Write `signsAs` only for a role that signs evidence: `author` for the signature of who made it, `audit` for that of an audit.
- A requirement whose evidence one key signed in two roles that must not be held together is a failure (`PROOF-012`).
- A requirement whose evidence lacks the signature of a role with `signsAs` is a failure (`PROOF-013`). The signature of the author is required even when no role for it is written. A role with `signsAs` is also a failure when the `ssot` settings have no `verification` (`PROOF-014`).
- **Signatures cannot be checked yet.** The signatures written in an evidence file do not count, so every requirement fails for now when the level of `verification` is `signed` or `audited`. With `recorded`, the roles are not compared with the signatures.
- Only the key tells whether two signers are different persons. Different names or models with the same key count as one person. One person with two keys cannot be found.
- A pair whose roles both give the same kind of signature (the implementation and the test in the example) can be checked only when the signatures hold the ID of the role. A pair in which one role does not sign cannot be checked. The summary shows the pairs that cannot be checked under `told by no signature`.
- A key does not tell a person from an agent, so whether `heldBy` was kept is not checked.
<!--@embedoc:end-->

#### Code and tests that reach no requirement

<!--@embedoc:ssot_text id="README-338"-->
Code and tests have to reach a requirement, through a design item for example. What does not is a failure by default.

| What | When it reaches a requirement |
|---|---|
| Fragment of `sources` | The design item that `@implements` names (for a decision, the design item that it refines) satisfies a requirement |
| File of `files` | An item that the `items` of its line, or `@implements` in its file header, names reaches a requirement |
| Test | The item that `@verifies` names (for an acceptance criterion, the item that holds it) reaches a requirement |
| Helper of `testSupport`, file of `generated` | One of the `items` of its line reaches a requirement |
| Line of `vendored` or `testData` | One of the `items` of the line reaches a requirement. This is not asked for each of its files, and a failure is reported once for the line |

An item taken from outside (`speckeeper.external`) has no relation to a requirement. In a line of `vendored`, name next to its ID the requirement or design item that it is used for.

Only until the design items are all linked to requirements, relax this with a reason, so that it does not fail.

`Pairs of requirements with something in common whose relation is not decided` in the summary is the number of pairs of requirements that have something in common and whose relation is not decided. It helps to find a relation that was not written, and is not a failure. With `--verbose`, the pairs by code and by value are listed.

- It counts the pairs with code that reaches only these two requirements, and the pairs with values for the same subject. For the pairs that have the same term, only the number is shown.
- A pair disappears when you write a relation (such as `dependsOnTargets`), or decide that there is none and write `finding: none` in `relationFindings`. Writing it in one of the two requirements is enough.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot-coverage/relaxed.config.yaml" region="relaxed"-->
```yaml
# speckeeper.config.yaml
ssot:
  requireRequirementTrace:
    enforce: false
    reason: The design items of the existing code are being linked to requirements (until 2026-06)
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-339"-->
- While it is relaxed, the first line of the summary always shows the number of what reaches no requirement, its breakdown and the reason.
- A setting without a reason, and `requireRequirementTrace: false`, are errors of the config.
<!--@embedoc:end-->

#### Embed SSOT texts and test examples in documents (embedoc)

<!--@embedoc:ssot_text id="README-341"-->
`speckeeper/embedoc` holds embeds for [embedoc](https://www.npmjs.com/package/embedoc) that write texts of the SSOT and examples of tests into documents for people. This README, except its headings, is written by embedoc too.

Add the embeds to the list of embedoc:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/embedoc.config.yaml" region="config"-->
```yaml
# embedoc.config.yaml
version: "1.0"
targets:
  - pattern: "./docs/**/*.md"
    comment_style: html
renderers_dir: ./embeds
```
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/embeds/index.ts" region="renderers"-->
```typescript
// embeds/index.ts
import { ssotText, testExample } from 'speckeeper/embedoc';

// @implements DS-4
export const embeds = {
  ssot_text: ssotText,
  test_example: testExample,
};
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-342"-->
Write markers into a document and run `npx embedoc build`: the content is written between the markers.

<pre>
&lt;!--@embedoc:ssot_text id="TX-1"--&gt;
&lt;!--@embedoc:end--&gt;

&lt;!--@embedoc:test_example file="test/orders.test.ts" region="verifies"--&gt;
&lt;!--@embedoc:end--&gt;
</pre>

| Embed | Attributes | Content |
|---|---|---|
| `ssot_text` | `id`, `field` (optional), `root` (optional) | The text of a field of an Instance. Without `field`, it is `text` for an explanation and `statement` for any other item |
| `test_example` | `file`, `region`, `fence` (optional) | The lines of a file from `// #region <name>` to `// #endregion` (`# #region <name>` in a language with `#` comments), as a code block with its language. With `fence="none"`, the lines are written as they are |

- A marker that names an ID, field, file or region that does not exist fails the build.
- With the globs of documents in `docs` of the config, `check` fails a document that has text outside the markers, headings aside.
- In a document of `docs`, `check` also fails when the text inside an `ssot_text` marker differs from the current text of the SSOT. `npx embedoc build` fixes it.
- `check` cannot tell that the content of `test_example` or another embed is stale. Run `embedoc build` in CI and make sure that there is no difference.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-343"-->
Write the explanatory texts of a document as Instances of explanations (`speckeeper.explanation`), and link them with `describesTargets` to the requirements, design items, terms or other items that they describe.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/ssot/ssot/explanations.yaml" region="explanation"-->
```yaml
# ssot/explanations.yaml
id: TX-1
title: How to use the total
text: Pass a list of the prices of the lines, and their sum is returned.
describesTargets: [DS-1]
```
<!--@embedoc:end-->

#### Migrating from 0.21

<!--@embedoc:ssot_text id="README-351"-->
- **The way to write annotations does not change until you add `ssot.fragments`.** The annotations of `sources` are still read inside JSDoc. After you add `fragments`, move the annotations in JSDoc to line comments.
- **The figures of `check --coverage` can go down.** The transitive coverage now counts only the IDs that are in the models.
- **`handlebars` is no longer a dependency.** A project that uses it adds it to its own dependencies.
- **`RELATION_CONSTRAINTS` is a table to read.** Changing it does not change the result of `validateRelationLevel`.

The [CHANGELOG](https://github.com/foo-ogawa/speckeeper/blob/main/CHANGELOG.md) has all changes.
<!--@embedoc:end-->

### Matching tests in other languages

<!--@embedoc:ssot_text id="README-361"-->
To generate the check code in another language, use `ssot-contracts` directly in the folder of `ssot.config.yaml`. For Python, for example, run `npx ssot-contracts compile-behaviors --lang python --out generated`.
The generation needs `typescript` as a development dependency. Go also needs gofmt, and the generated Rust code the dependency `regex = "1.5.5"`.

`verifyTests` of `speckeeper/dsl` matches annotations such as `@verifies FR-001` in Go, Python, PHP and Rust test files by the original ID. It matches the titles of TypeScript tests too. For the test results, `resultPath` names JUnit XML, the JSON of Vitest or Jest, or the output of `go test -json`.

| Tests | How to write the result file |
|---|---|
| Go | `gotestsum --junitfile results.xml -- ./...`, or `go test -json ./... > results.json` |
| Rust | `cargo nextest run`, with the output file in `profile.default.junit.path` of its config |
| Python | `pytest --junitxml=results.xml` |
| PHP | `phpunit --log-junit results.xml` |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-362"-->
A result in JUnit XML or in the output of `go test -json` is linked to an ID by the name of the test function or by the title of the test. The ID passes only when all of its results passed.

Module names, subtest names (`TestX/…`), arguments (`test_x[…]`) and data set names (`with data set …`) are left out of the match. In a title that contains a space, `[…]` and `/` are read as part of the title.

- **Titles** (node:test, bats, ...): an ID in the title is matched as it is (`FR-001 stores the order`). The rule for where an ID begins and ends is the one for the titles of Vitest and Jest (see [Built-in scanners](#built-in-scanners)).
  - `FR-002 adds [FR-001]` contains a space, so it is linked to both `FR-001` and `FR-002`.
  - `login[FR-001]` has no space and cannot be told from an argument, so it is not linked.
- **Function names**: each character of the ID that is no letter or digit is replaced by `_` (`Test_FR_001`, `test_fr_001`). Upper and lower case are the same. `test_fr_001_01` is `FR-001-01`.
- For several test functions of one ID, add a description after `__` (`test_fr_001__rejects_empty`).
- IDs that become the same name, such as `FR-001` and `FR_001`, are both `notFound`.
<!--@embedoc:end-->

## Per-Spec LLM Review

<!--@embedoc:ssot_text id="README-401"-->
`speckeeper review` judges each target of a declared check with an LLM and records the judgment in `review/<check>/<target>.yaml`. `speckeeper lint` then gates on the records without calling the LLM. So the usual setup is: judge locally, commit the records, and let CI check them.
<!--@embedoc:end-->

### Declaring checks

<!--@embedoc:ssot_text id="README-402"-->
A check is declared in the config (`review.checks`, with `select()`) or on a model next to its `lintRules` (`reviewChecks`, one target per spec by default):
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/review/speckeeper.config.ts" region="config"-->
```typescript
// speckeeper.config.ts
import { z } from 'zod';
import { defineConfig, defineReviewOutput, relationsContext } from 'speckeeper';
import design from './design';

export default defineConfig({
  models: design.models,
  specs: design.specs,
  review: {
    adapter: 'claude',
    allowApiKey: false,            // refuse to run on a billed API key (exit 13)
    timeoutSeconds: 600,           // upper limit of one judge call (the default)
    contextProviders: [relationsContext({ depth: 2, relationTypes: ['satisfies', 'refines'] })],
    checks: [{
      id: 'req-verifiability',
      description: 'Each acceptance criterion can be verified',
      select: (registry) => [...registry.models.requirement.keys()].map((id) => ({ id, specIds: [id] })),
      rules: [
        { code: 'AC-VAGUE', severity: 'warning', description: 'A criterion without a number or a decision rule' },
        { code: 'AC-NO-ERROR', severity: 'error', description: 'No criterion for the error or boundary case' },
      ],
      prompt: { file: 'prompts/verifiability.md' },
      output: defineReviewOutput({ findingExtra: { reason: z.string() } }),
      modelClass: 'standard',
    }],
    gate: { stale: 'error', openFindings: 'error', blocking: ['error'], judgeChange: 'ignore' },
  },
});
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-403"-->
The fields of a check (`ReviewCheck`), of a rule (`ReviewRule`), of `review` (`ReviewConfigInput`) and of the gate (`ReviewGateConfig`):
<!--@embedoc:end-->

<!--@embedoc:type_fields file="src/review/types.ts" type="ReviewCheck"-->
| Field | Type | Description |
| --- | --- | --- |
| `id` (required) | `string` | Check ID; names the record directory |
| `description` (required) | `string` | What the check judges |
| `select` | `(registry: ReviewRegistry) => ReviewTarget[]` | The targets to judge. Required for a check declared in the config; a check declared on a model defaults to one target per spec of that model. |
| `context` | `string \| ContextProvider` | Context provider, or the ID of one (built-in: `relations`, `ssot-trace`). Default `relations` |
| `prompt` (required) | `ReviewPrompt` | What the judge is told to review: the text, or a file relative to the project root |
| `rules` | `ReviewRule[]` | The points the check reviews. When given, the judge reports findings only under these codes and each finding's severity is its rule's. When omitted, the judge chooses the code and the severity. |
| `output` | `ReviewOutputDefinition` | Output shape; the common finding shape when omitted |
| `modelClass` | `ReviewModelClass` | Default `standard` |
| `verify` | `{ prompt: ReviewPrompt; modelClass?: ReviewModelClass }` | Re-check each finding in a separate call |
<!--@embedoc:end-->

<!--@embedoc:type_fields file="src/review/types.ts" type="ReviewRule"-->
| Field | Type | Description |
| --- | --- | --- |
| `code` (required) | `string` | Finding code; the judge may only use declared codes |
| `severity` (required) | `'error' \| 'warning' \| 'info'` | Severity every finding of this rule is recorded with (the judge does not choose it) |
| `description` (required) | `string` | What the rule reports |
<!--@embedoc:end-->

<!--@embedoc:type_fields file="src/review/types.ts" type="ReviewConfigInput"-->
| Field | Type | Description |
| --- | --- | --- |
| `checks` | `ReviewCheck[]` | The checks to judge, in addition to the ones that the models declare |
| `contextProviders` | `ContextProvider[]` | Context providers checks can name by ID |
| `dir` | `string` | Record directory: relative to the project root, or an absolute path, which may be outside it. Default `review` |
| `adapter` | `ReviewAdapterName` | Default `claude` |
| `allowApiKey` | `boolean` | When false, refuse to judge with an API key (exit 13). Default true |
| `timeoutSeconds` | `number` | Upper limit of one judge call in seconds, including its one correction. Default 600 |
| `claudeExecutable` | `string` | Claude Code executable the claude adapter runs, instead of the one the Claude Agent SDK selects for Node's own architecture. Relative to the project root. |
| `gate` | `ReviewGateConfig` | What `lint` reports for missing, stale and open judgments |
<!--@embedoc:end-->

<!--@embedoc:type_fields file="src/review/types.ts" type="ReviewGateConfig"-->
| Field | Type | Description |
| --- | --- | --- |
| `stale` | `ReviewGateSeverity` | Severity of REVIEW-001 (missing or stale record). Default `error` |
| `openFindings` | `ReviewGateSeverity` | Severity of REVIEW-002 (open blocking finding). Default `error` |
| `blocking` | `Array<'error' \| 'warning' \| 'info'>` | Finding severities REVIEW-002 counts. Default `['error']` |
| `judgeChange` | `'ignore' \| 'warning' \| 'stale'` | What a record judged by a different adapter or model means. `ignore` (default): nothing; `warning`: REVIEW-004; `stale`: the record is stale. |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-404"-->
- `context`: the default `relations` gives the target's specs and the specs reachable over relations, found the way `impact` finds them. `ssot-trace` gives an SSOT Instance with the text of the fragments and tests that name it, so a change of that code makes the record stale.
- `rules`: the codes are the project's own. With rules, the judge may report only declared codes. Another code is sent back once and then fails the target. Each finding is recorded with the severity of its rule, so the gate does not depend on the judge.
- `prompt`: the text itself, or `{ file }` relative to the root of the project. With `rules`, it carries what the rules share. Without them, it describes the points, and the judge chooses the code and the severity.
- `output`: `defineReviewOutput` adds fields to the common finding shape. `code`, `severity`, `message`, `subject`, `location`, `evidence` and `suggestion` are fixed.
- `modelClass`: `fast`, `standard` or `thinking`. `@aaac/runtime` resolves the class to a model.
- `verify`: a false positive is kept with `status: false_positive`.
<!--@embedoc:end-->

### Running

<!--@embedoc:test_example file="test/docs/readme/review/commands.sh" region="run"-->
```bash
npx speckeeper review --dry-run                       # what would be judged, why, and the estimated tokens
npx speckeeper review                                 # judge missing and stale targets
npx speckeeper review --check req-verifiability --target REQ-012 --force
npx speckeeper review --show-packet --target REQ-012  # the exact input, no LLM call
npx speckeeper review --emit packets                  # hand packets to someone else ...
npx speckeeper review ingest packets                  # ... and record their results
npx speckeeper review rebaseline --reason "fixed a typo in the prompt"
npx speckeeper review --prune                         # remove records of checks or targets that are gone
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-405"-->
- Each packet (role, check prompt, context, output schema) is hashed. A target is judged again only when the hash of its packet changed (a prompt, a spec in its context, or a file that the context read), or, with `gate.judgeChange: stale`, when the configured model changed.
- `--dry-run` names the changed inputs and the relation path to a changed spec.
- `rebaseline` accepts a change that cannot affect the verdict without judging again. It records the reason, the changed inputs and the git HEAD in the record.
- `--prune` removes records only. Other files of the folder are kept.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-406"-->
Before it calls the LLM, `review` checks the credentials:

- The `claude` adapter takes `ANTHROPIC_API_KEY` / `ANTHROPIC_AUTH_TOKEN` (API key), `CLAUDE_CODE_OAUTH_TOKEN`, or the logged-in Claude Code (not in CI).
- Without credentials the run is skipped with exit 0. With `--require-judge` it exits 14.
- It then makes one short call to the judge. Rejected credentials, such as an expired login, are handled the same way (exit 0, or 14), and the message says how to log in again (run `claude` and enter `/login`, or set `CLAUDE_CODE_OAUTH_TOKEN`).
- A judge that does not answer stops the run with exit 12.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-407"-->
- The judge gets no tools and an empty working directory.
- Each call has a time limit (`review.timeoutSeconds`). A judge that does not answer in time is stopped together with its process, the run ends with exit 12, and the records already written are kept.
- A finding that names an unknown spec or field, or quotes text that is not in the context, is sent back once for correction and otherwise fails the target.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-408"-->
**Where the judge runs.** The `claude` adapter runs Claude Code through the Claude Agent SDK, which picks the Claude Code build for the CPU architecture that Node.js runs as.

- On an Apple silicon Mac, an x64 Node.js (for example of an Intel Homebrew) makes it pick the x64 build, which hangs at start under Rosetta. `review` stops before judging in that case and says so.
- Use an arm64 Node.js and install the dependencies again with it, or set `review.claudeExecutable` to a Claude Code executable.
- `--dry-run`, `--show-packet` and `--emit` do not call the judge and are not affected.
<!--@embedoc:end-->

### Records and the lint gate

<!--@embedoc:ssot_text id="README-409"-->
- Records are written with a fixed key order, so changes show as small diffs.
- The `status` of a finding is `open`, `false_positive` or `dismissed` (with a `statusNote`).
- A status set by a person carries over to a new judgment when the fingerprint of the finding (check, target, code, subject or quote, evidence) matches exactly one finding.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-410"-->
`lint` reports these codes:

| Code | Reported when | Default |
|------|---------------|---------|
| `REVIEW-001` | A target has no record, or its record is stale | error (`gate.stale`) |
| `REVIEW-002` | A record has an `open` finding of a blocking severity (`gate.blocking`) | error (`gate.openFindings`) |
| `REVIEW-003` | The check or target of a record no longer exists | warning |
| `REVIEW-004` | A record was judged by another model (`gate.judgeChange: warning`) | warning |

`review` exits 0 whether or not there are findings: `lint` decides. The exit codes of `review`:
<!--@embedoc:end-->

<!--@embedoc:command_exit_codes id="CMD-REVIEW"-->
| Exit code | Meaning |
| --- | --- |
| 0 | Review completed, or skipped because no LLM credentials are available |
| 1 | Configuration error, or a target whose output stayed invalid after one correction |
| 11 | Runtime dependency missing (@aaac/runtime) |
| 12 | LLM provider or adapter error, including usage limits; records already written are kept |
| 13 | An API key would be used while review.allowApiKey is false |
| 14 | --require-judge was given and no LLM credentials are available |
<!--@embedoc:end-->

## Validation Features

### Design Integrity (lint)

<!--@embedoc:test_example file="test/docs/readme/outputs.md" region="lint" fence="none"-->
```bash
$ npx speckeeper lint

speckeeper lint

  Design: design/

  Loaded: 3 models

  Running lint checks...

  ✓ No issues found
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-501"-->
Checks include:

- **ID uniqueness**: no duplicate IDs within a model type
- **ID conventions**: naming patterns (e.g. `FR-001`, `COMP-AUTH`), by the rule `idFormat`
- **Reference integrity**: every referenced ID exists
- **Relation level constraints**: each relation type allows only some model levels for its source and target (see [Relation Types](#relation-types))
- **Circular dependency detection**: no cycle through one-way relations (`relatedTo` and `traces` link both ways and are not followed)
- **Phase gates**: TBD items are resolved by the target phase
- **Custom lint rules**: the validation that a model defines
- **Schema validation**: a spec written in TypeScript that violates the `schema` of its model is an error (rule `schema`) and is not passed to the `lintRules` of the model. The rules see the data as you declared it, not the parsed result, so a schema that converts values rejects a spec that already holds the converted value. Specs of YAML / JSON files are validated when they are loaded.
<!--@embedoc:end-->

### External SSOT Validation (check)

<!--@embedoc:ssot_text id="README-511"-->
`check` validates your specifications against the implementation artifacts. It makes one **global source scan** across all configured sources, then optionally runs **deep validation** with rules of the models.

1. **Existence check** (automatic): is the spec ID found in a configured source?
2. **Structural check** (by `deepValidation`): does the structure of the matched object match (e.g. HTTP method, table columns)?
3. **Type check** (by `deepValidation`): do the types match (e.g. parameter types, column types)?
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="DOC-602"-->
Sources are scanned even when there is no spec, so a configured file that does not exist fails the check. When models are registered but none of them has a spec, `check` and `lint` say so on stderr without changing the result. Specs may share a lookup key; a match on it counts for each of them.
<!--@embedoc:end-->

#### Source configuration

<!--@embedoc:ssot_text id="README-512"-->
Define the sources of the global scan in `speckeeper.config.ts`:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/validation/speckeeper.config.ts" region="config"-->
```typescript
// speckeeper.config.ts
import { defineConfig } from 'speckeeper';
import design from './design/index';

export default defineConfig({
  models: design.models,
  specs: design.specs,
  sources: [
    {
      type: 'openapi',
      paths: ['api/openapi.yaml'],
      relation: 'implements',
    },
    {
      type: 'ddl',
      paths: ['db/schema.sql'],
      relation: 'implements',
    },
    {
      type: 'annotation',
      paths: ['tests/**/*.test.ts'],
      relation: 'verifiedBy',
    },
    {
      type: 'annotation',
      paths: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts'],
      relation: 'implements',
    },
  ],
});
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-513"-->
The fields of a source (`SourceConfig`):
<!--@embedoc:end-->

<!--@embedoc:type_fields file="src/core/config-api.ts" type="SourceConfig"-->
| Field | Type | Description |
| --- | --- | --- |
| `type` (required) | `string` | Source type identifier. Built-in: 'openapi', 'ddl', 'annotation' |
| `paths` (required) | `ExternalSsotPaths` | External SSOT file paths to scan; the folders that a pattern also names are passed over |
| `exclude` | `string[]` | Exclusion patterns |
| `relation` (required) | `'implements' \| 'verifiedBy'` | Relation type: how matches relate to specs |
| `contentPatterns` | `RegExp[]` | Content search patterns (for annotation type) |
| `scanner` | `SourceScanner` | Custom scanner plugin (required when type is not a built-in) |
<!--@embedoc:end-->

#### Built-in scanners

<!--@embedoc:ssot_text id="README-514"-->
| Scanner | Finds spec IDs via | Deep validation |
|---------|-------------------|-----------------|
| `openapi` | operationId, path segment, schema name, `x-spec-id` | HTTP method, parameter names/types, response property names/types |
| `ddl` | Table name (case-insensitive, schema prefix stripped) | Column names, column types (containment-based, see below) |
| `annotation` | `@verifies`, `@implements`, `@traces` annotations | — |

Annotations work in any comment style (`//`, `#`, `--`, `/* */`, `<!-- -->`), and commas or spaces separate the IDs.

**Exception**: the check of the fragments (`ssot.fragments`) reads only a line comment (`//`, `#`) directly before the declaration or the test. An annotation in a JSDoc or `/* */` comment there fails the check (see [Writing annotations](#writing-annotations)).
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="DOC-602-2"-->
An annotation names whole IDs: letters, digits, `_` and `-`, joined by `.` into one ID (`FR-1.2` is not `FR-1`); a period that ends a sentence is not part of the ID. A word with a `.` that is not a spec ID ends the list of the built-in annotation patterns.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/validation/tests/unit/auth.test-source.ts" region="verifies"-->
```typescript
// tests/unit/auth.test.ts
import { describe, expect, it } from 'vitest';
import { AuthHandler } from '../../src/auth/handler';

// @verifies FR-001, FR-001-01
describe('User Authentication', () => {
  it('grants access with valid credentials', () => {
    expect(new AuthHandler().signIn('user@example.com', 'secret')).toBe(true);
  });
});
```
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/validation/src/auth/handler.ts" region="implements"-->
```typescript
// src/auth/handler.ts
// @implements FR-001
export class AuthHandler {
  signIn(email: string, password: string): boolean {
    return email !== '' && password !== '';
  }
}
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-522"-->
The test verification of `speckeeper/dsl` (`verifyTests`, `parseTestResults`) finds an ID in these names:

- the title of a test (`describe`, `it`, `test`, and a title in a result file) and the name of a result file, by the rule below
- the name of a test function in JUnit XML and in the output of `go test -json`, with `_` in place of `-` (see [Matching tests in other languages](#matching-tests-in-other-languages))

In JUnit XML and in the output of `go test -json`, the module name, the name of a subtest (`TestX/…`), the arguments (`test_x[…]`) and the name of a data set (`with data set …`) are left out before the ID is read. In a title with a space, `[…]` and `/` are part of the title.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="DOC-107"-->
The spec ID reference check and the test result parsing do not take a longer ID for a shorter one. In a test title, an ID counts when no letter, digit or `-` touches it and no `.` followed by a digit comes after it (`FR-1` is not found in `FR-10`, `FR-1.2` or `FR-1-01`). In the name of a result file, `-` and `.` also join the ID to the words around it (`auth-FR-001.test.ts`, `FR-001-login.test.ts`), so only a letter or digit that touches it, or `-` or `.` followed by a digit after it, makes it another ID.
<!--@embedoc:end-->

#### Deep validation (optional)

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

<!--@embedoc:ssot_text id="README-516"-->
An `openapi` match on an operation (`operationId`, `x-spec-id` on the operation) is validated against that operation.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="DOC-1004"-->
A match on a schema name, a path segment or an `x-spec-id` outside an operation carries no operation. Deep validation then evaluates the operation the mapper names with `path` and `method`; if the path has other methods only, that is a method mismatch warning. When none of a spec's OpenAPI matches offers an operation to evaluate, the check fails with an error. A mapping without `method`, `parameters` and `responseProperties` evaluates nothing.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-517"-->
Column, parameter and property types are compared by containment (`isTypeContainedBy` of `speckeeper/dsl`): `SMALLINT` ⊂ `INT` ⊂ `BIGINT`, `FLOAT` ⊂ `DOUBLE`, `CHAR` ⊂ `VARCHAR` ⊂ `TEXT`. Between different integer types the number in parentheses is not compared.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="DOC-1012"-->
The type of the DDL must hold every value of the type the spec gives. Where both give a length, the DDL must not be shorter for the same type name, and `CHAR`, `VARCHAR` and `TEXT` compare the lengths across the type names too. `DECIMAL` (`NUMERIC`) must have at least the integer digits (precision − scale) and the scale of the spec, an omitted scale being 0.
<!--@embedoc:end-->

#### Lookup keys (when spec ID differs from external identifier)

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

<!--@embedoc:ssot_text id="README-519"-->
- The scan of the DDL sources then searches for `spec.tableName` instead of `spec.id`. A match is mapped back to the spec ID for the report and the deep validation.
- A source type that `lookupKeys` does not list falls back to `spec.id`.
<!--@embedoc:end-->

#### Custom scanners

<!--@embedoc:ssot_text id="README-520"-->
For file formats that the built-in scanners do not cover, give a source a `SourceScanner`. Its `findSpecIds` returns the matches, each with `specId`, `location` and an optional `context`, which the deep validation reads.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/validation/custom-scanner.config.ts" region="config"-->
```typescript
// speckeeper.config.ts
import { defineConfig } from 'speckeeper';
import type { SourceScanner } from 'speckeeper';
import design from './design/index';

// A spec ID is the name of a message
const protoScanner: SourceScanner = {
  findSpecIds(content, specIds, filePath) {
    const messages = [...String(content).matchAll(/^message\s+(\w+)/gm)].map((match) => match[1]);
    return specIds
      .filter((id) => messages.includes(id))
      .map((specId) => ({ specId, location: `${filePath}:${specId}` }));
  },
};

export default defineConfig({
  models: design.models,
  specs: design.specs,
  sources: [
    { type: 'proto', paths: ['proto/**/*.proto'], relation: 'implements', scanner: protoScanner },
  ],
});
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-523"-->
In the same way, a project can compare its design with a format that no built-in scanner reads. This example ([its files](https://github.com/foo-ogawa/speckeeper/tree/main/test/docs/readme/cloudformation)) compares the design with the logical IDs of the resources of a CloudFormation template. The model names the logical ID of a spec with `lookupKeys`, by the `type` of the source:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/cloudformation/design/resource.ts" region="lookup-keys"-->
```typescript
// design/resource.ts, in class ResourceModel extends Model<typeof ResourceSchema>
protected lookupKeys: LookupKeyConfig<Resource> = {
  cloudformation: (spec) => spec.logicalId,
};
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-524"-->
The scanner reads the template with the package `yaml`, which the project adds to its dependencies. The short forms of the functions (`!Ref`, `!Sub`, `!GetAtt`) are read:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/cloudformation/speckeeper.config.ts" region="config"-->
```typescript
// speckeeper.config.ts
import { parse } from 'yaml';
import { defineConfig, mergeSpecs } from 'speckeeper';
import type { SourceScanner } from 'speckeeper';
import resources from './design/resource';

// Finds the logical IDs of the resources of a template. The short forms (!Ref, !Sub, !GetAtt) are read as their plain values
const cloudFormationScanner: SourceScanner = {
  findSpecIds(content, logicalIds, filePath) {
    const template = parse(String(content), { logLevel: 'error' }) as { Resources?: Record<string, unknown> };
    return logicalIds
      .filter((id) => Object.hasOwn(template.Resources ?? {}, id))
      .map((specId) => ({ specId, location: `${filePath}:${specId}` }));
  },
};

const design = mergeSpecs(resources);

export default defineConfig({
  models: design.models,
  specs: design.specs,
  sources: [
    { type: 'cloudformation', paths: ['infra/**/*.yaml'], relation: 'implements', scanner: cloudFormationScanner },
  ],
});
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-525"-->
A spec whose resource is not in the template, or is there under another name, is a warning (`Spec ID "INFRA-002" not found`), and `check --strict` fails. Only the names are compared, not the types and the properties of the resources.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-521"-->
The output of `check` for the sources of [Source configuration](#source-configuration) (an entity, a requirement and a use case that no source names):
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/outputs.md" region="check" fence="none"-->
```bash
$ npx speckeeper check

speckeeper check

  Design: design/
  Type:   all


  ⚠ [UC-001] Spec ID "UC-001" not found in any configured source

  Summary: 0 errors, 1 warnings
```
<!--@embedoc:end-->

#### Transitive coverage

<!--@embedoc:ssot_text id="README-531"-->
Narrative-level specs (e.g. use cases) rarely have an annotation such as `@verifies UC-001` in code. They are verified through a chain: requirements satisfy the use case, and tests verify those requirements. `coverage.transitiveRelations` counts such specs:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/validation/coverage.config.ts" region="coverage"-->
```typescript
// speckeeper.config.ts, in defineConfig({ ... })
coverage: {
  transitiveRelations: ['satisfies'],
  threshold: 80, // the default; check --coverage exits 1 below it
},
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-532"-->
When `speckeeper check --coverage` runs:

1. The global scan gives the specs that are **directly covered** (found in external sources). Without `sources`, no spec is directly covered.
2. For each transitive relation type, the relation graph is walked.
3. A spec is **transitively covered** when ALL specs that relate to it by a transitive relation are covered (directly or transitively).

No code per model is needed. Chains of several levels are supported: with `transitiveRelations: ['satisfies', 'verifies']`, if TEST-001 verifies FR-001 and FR-001 satisfies UC-001, then UC-001 is covered when TEST-001 is directly matched.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="DOC-604-2"-->
**Pass and fail**

`check --coverage` fails when the rate of a coverage checker or the transitive coverage is below `coverage.threshold`. The built-in rates (`relationCoverage` and transitive coverage) are compared unrounded and shown cut off to a whole percent. The `targetModel` of `relationCoverage` must be a registered model or a model of the specs; a registered model without specs counts as 100%. Transitive coverage is computed with or without `sources`.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-533"-->
- 249 of 250 is below a threshold of 100 and reads as 99%.
- `check <type>` exits 1 when no configured source has the type, because it would measure nothing and pass.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/outputs.md" region="coverage" fence="none"-->
```bash
$ npx speckeeper check --coverage

speckeeper check

  Design: design/
  Type:   all


  ✓ All checks passed

  Coverage checks...

  Transitive coverage (via satisfies)
  ─────────────────────────────────────
  Total:     3
  Covered:   3  (2 direct + 1 transitive)
  Uncovered: 0
  Coverage:  100%

  ─────────────────────────────────────
  ✓ All coverage checks passed (≥80%)
```
<!--@embedoc:end-->

## Model Levels & Traceability

<!--@embedoc:ssot_text id="DOC-701"-->
**Model Level Definition**

Models are classified into the following levels by abstraction (L0 is most abstract):

| Level | Perspective | Model Examples | Description |
|-------|-------------|----------------|-------------|
| L0 (Business+Domain) | Why / Problem space | UseCase, Actor, Term, Goal | Outcomes/values to achieve, business flows, terminology, business rules |
| L1 (Requirements) | What | Requirement, Constraint | Functional/non-functional requirements, constraints, acceptance criteria |
| L2 (Design) | How (Policy) | Component, Entity, ProcessFlow | Architecture, structure, domain model, policies |
| L3 (Detailed Design/Implementation) | How to build | Screen, APIRef, TableRef, IaCRef | Concrete screen/API/DB definitions, external SSOT references |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-602"-->
Relations between models enable **impact analysis**. The output for the requirement of the Quick Start:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/outputs.md" region="impact" fence="none"-->
```bash
$ npx speckeeper impact FR-001

speckeeper impact

  Target:    FR-001
  Depth:     3
  Direction: both

  Analyzing impact...

  Direct impact (1):
    → UC-001 (usecase)

  Total: 1 impacted elements
```
<!--@embedoc:end-->

### Relation Types

<!--@embedoc:ssot_text id="DOC-701-3"-->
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
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-603"-->
- The levels are the `modelLevel` of the models. A relation that touches a model without a level is not checked.
- See [IMPACT-701 in the framework specification](./docs/framework_requirements_spec.md#impact-701-inter-model-relations) for the level model and the cycle rules.
<!--@embedoc:end-->

## Customizing Models

<!--@embedoc:ssot_text id="README-611"-->
Scaffolded models provide a base schema (id, name, description, relations). Customize them, or add domain-specific models with the factory functions of `speckeeper/dsl`:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/runbook/runbook.ts" region="model"-->
```typescript
import { z } from 'zod';
import { Model, RelationSchema } from 'speckeeper';
import type { LintRule, Exporter, ModelLevel } from 'speckeeper';
import { requireField, arrayMinLength } from 'speckeeper/dsl';

const RunbookSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  severity: z.enum(['critical', 'high', 'medium', 'low']),
  steps: z.array(z.object({
    action: z.string(),
    verification: z.string().optional(),
  })),
  relations: z.array(RelationSchema).optional(),
});

type Runbook = z.input<typeof RunbookSchema>;

export class RunbookModel extends Model<typeof RunbookSchema> {
  readonly id = 'runbook';
  readonly name = 'Runbook';
  readonly idPrefix = 'RB';
  readonly schema = RunbookSchema;
  readonly description = 'Incident runbooks';
  protected modelLevel: ModelLevel = 'L3';

  protected lintRules: LintRule<Runbook>[] = [
    requireField<Runbook>('description', 'error'),
    arrayMinLength<Runbook>('steps', 1),
  ];

  protected exporters: Exporter<Runbook>[] = [];
}
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-612"-->
`speckeeper/dsl` exports:
<!--@embedoc:end-->

<!--@embedoc:module_exports file="src/core/dsl/index.ts"-->
| Export | Description |
| --- | --- |
| `baseSpecSchema` | The fields that every spec has (`id`, `name`, `description`, `relations`), for a model to extend with its own fields. |
| `externalRefSourceSchema` | Where an external SSOT target lives. |
| `externalRefSchema` | Fields every external SSOT reference shares. |
| `apiRefSchema` | Reference to an OpenAPI operation |
| `tableRefSchema` | Reference to a table in a DDL or Prisma schema; the built-in scanners read the DDL only |
| `iacRefSchema` | Reference to a resource in a CloudFormation or Terraform template; no built-in scanner reads the template |
| `batchRefSchema` | Reference to a batch definition (Step Functions, EventBridge, ...); no built-in scanner reads the definition |
| `requireField` | Require a string field to be non-empty. |
| `arrayMinLength` | Require an array field to have at least `min` elements. |
| `idFormat` | Require the `id` field to match a prefix-based format. |
| `childIdFormat` | Require child element IDs to follow parent ID (e.g. `FR-001-01`). |
| `markdownExporter` | Create a markdown exporter from declarative configuration. |
| `relationCoverage` | A coverage checker that counts the specs of another model that the relations of the specs of this model name. |
| `verifyTests` | Verify a spec against its test code. |
| `findTestFiles` | Test file search: expand the declared path or glob. |
| `parseTestResults` | Test result parsing: read the framework's report (`readTestReport`) and classify each spec ID. |
| `isTypeContainedBy` | Returns true if ddlType can hold all values representable by specType. |
| `ImplementsRelationSchema` | A relation to an external artifact that implements the spec: its target, the type of the target and the path of its source. |
| `VerifiedByRelationSchema` | A relation to test code that verifies the spec: its target, the path of the test and the test framework. |
| `runGlobalScan` | Run global scan across all configured sources. |
| `runDeepValidation` | Run deep validation for a spec against its matched sources. |
| `openapiScanner` | The scanner of the source type `openapi`: finds the specs in a parsed OpenAPI document. |
| `ddlScanner` | The scanner of the source type `ddl`: finds the specs as the tables of a DDL file. |
| `annotationScanner` | The scanner of the source type `annotation`: finds the specs that the annotations of a file name. |
| `createAnnotationScanner` | Create an annotation scanner with custom content patterns. |
<!--@embedoc:end-->

## CI Integration

<!--@embedoc:test_example file="test/docs/readme/ci/design.yml" region="workflow"-->
```yaml
name: Design Validation
on:
  pull_request:
    paths: ['design/**', 'speckeeper.config.ts']

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm ci
      - run: npx speckeeper lint --strict
      - run: npx speckeeper check
      - run: npx speckeeper drift --fail-on-drift
      # Optional: LLM semantic audit (requires API key)
      # - run: npx speckeeper audit-requirements --adapter openai --report-format json --fail-on error
      #   env:
      #     OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```
<!--@embedoc:end-->

## Agent-Native Toolchain

<!--@embedoc:ssot_text id="README-701"-->
speckeeper is made for development workflows in which AI agents take part in design review, traceability analysis and quality assurance. The domain-specific semantic reasoning is inside the toolchain, which returns structured results. Humans, CI systems and AI agents consume them in the same way.
<!--@embedoc:end-->

### Deterministic checks first

<!--@embedoc:ssot_text id="README-702"-->
What a machine can validate is validated deterministically: ID uniqueness, reference integrity, circular dependencies, phase gates, conformance to external SSOTs, drift, and impact analysis over the relation graph.
<!--@embedoc:end-->

### Semantic audit inside the toolchain

<!--@embedoc:ssot_text id="README-703"-->
LLM-based commands handle the reasoning that is difficult to express as static rules:
<!--@embedoc:end-->

<!--@embedoc:command_table ids="CMD-AUDIT-REQ,CMD-PROPOSE-TRACE,CMD-EXPLAIN-IMPACT,CMD-PROPOSE-AC"-->
| Command | Description |
| --- | --- |
| `speckeeper audit-requirements` | Semantic requirement quality audit via LLM (verifiability, ambiguity, granularity, terminology, design-mixing) |
| `speckeeper propose-trace-links` | Propose candidate traceability links between specs with confidence scores and rationale |
| `speckeeper explain-impact` | Translate impact analysis JSON (from stdin) into human-readable explanation for PM/executive audiences |
| `speckeeper propose-acceptance-criteria [specIds]` | Propose testable acceptance criteria in Given/When/Then format for specified specs |
<!--@embedoc:end-->

### Structured findings

<!--@embedoc:ssot_text id="README-704"-->
LLM output is not free-form text. The results conform to typed schemas: `RequirementAuditResult`, `TraceLinkResult`, `ImpactExplainResult` and `AcceptanceCriteriaResult`. The results of an audit have the common `AgentAuditResult` / `AgentFinding` shape, so that higher-level workflow agents can aggregate findings across toolchains.
<!--@embedoc:end-->

### Tool-owned domain knowledge

<!--@embedoc:ssot_text id="README-705"-->
speckeeper owns the rules and the reasoning for the quality of design specifications. A top-level agent prompt needs no design review heuristics: the agent invokes the command and interprets the structured output.
<!--@embedoc:end-->

### Agent-readable interface

<!--@embedoc:ssot_text id="README-706"-->
[cli-contract.yaml](cli-contract.yaml) describes the capabilities in machine-readable form: artifacts read and written, side effects, risk levels, confirmation requirements and output schemas.
<!--@embedoc:end-->

### LLM Adapter Configuration

<!--@embedoc:ssot_text id="README-707"-->
| Adapter | Default model | Environment variable |
|---------|---------------|---------------------|
| `openai` | runtime default | `OPENAI_API_KEY` |
| `gemini` | runtime default | `GEMINI_API_KEY` |
| `claude` | runtime default | `ANTHROPIC_API_KEY` |
| `mock` | — | — |

`@aaac/runtime` defines the default models, which may change between releases. Use `--model` to pin a model, or `AGENT_RUNTIME_MODEL_<CLASS>` (for example `AGENT_RUNTIME_MODEL_STANDARD`) to pin the model that a model class resolves to.

```bash
# Install the runtime dependency to enable LLM features
npm install --save-dev @aaac/runtime
```
<!--@embedoc:end-->

## Technology Stack

<!--@embedoc:ssot_text id="README-801"-->
| Component | Technology |
|-----------|-----------|
| Language | TypeScript (Node.js) |
| Schema validation | [Zod](https://github.com/colinhacks/zod) |
| SSOT engine | [ssot-contracts](https://www.npmjs.com/package/ssot-contracts): Contracts, Instances and Renderer Contracts |
| LLM integration | [@aaac/runtime](https://www.npmjs.com/package/@aaac/runtime) (optional peer dependency) |
| Agent DSL | [agent-contracts](https://www.npmjs.com/package/agent-contracts): agent, task and workflow definitions |
| CLI contract | [cli-contracts](https://www.npmjs.com/package/cli-contracts): machine-readable interface specification |
| Package manager | npm |
<!--@embedoc:end-->

## Documentation

<!--@embedoc:ssot_text id="README-802"-->
- **[Model Definition Guide](./docs/model-guide.md)**: start here for model customization and the API reference
- [Framework Requirements Specification](./docs/framework_requirements_spec.md): detailed feature specifications
- [Model Entity Catalog](./docs/model_entity_catalog.md): model hierarchy and relation types
- [docs/cli-reference.md](./docs/cli-reference.md): generated CLI reference (commands, options, exit codes, AI agent policies)
- [cli-contract.yaml](./cli-contract.yaml): machine-readable CLI contract ([CLI Contracts](https://www.npmjs.com/package/cli-contracts) format)
- [dsl/](https://github.com/foo-ogawa/speckeeper/tree/main/dsl): agent DSL definitions (agent, tasks, workflows, handoff types, guardrails)
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-803"-->
## Compatibility

- Node.js >= 22.5.0 (the version that `ssot-contracts` requires; Node.js 22.0 to 22.4 are not supported from speckeeper 0.20.0)
- TypeScript >= 5.0 (an optional peer dependency). `ssot.fragments` reads TypeScript and JavaScript files with the compiler API of TypeScript 5.x or 6.x. A file with syntax that the installed version cannot read (it may be newer than the version) fails with its line and counts no fragment. TypeScript 7 has no such API: with it, `ssot.fragments` cannot read these files, and `ssot validate` and `ssot generate` cannot generate the Behaviors at run time.
<!--@embedoc:end-->

## Contributing

<!--@embedoc:ssot_text id="README-804"-->
```bash
# Install dependencies
npm install

# Run tests
npm test

# Lint
npm run lint

# Full CI check
npm run ci
```

Do not edit the text of this README: write it in `ssot/instances/`, and run `npm run docs`.
<!--@embedoc:end-->

## License

<!--@embedoc:ssot_text id="README-805"-->
MIT
<!--@embedoc:end-->
