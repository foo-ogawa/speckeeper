# Test Reference List

| ID | Description | Framework | Requirements Count |
|----|-------------|-----------|-------------------|
| TEST-003 | Config file loading utility verification test | vitest | 3 |
| TEST-004 | File writing utility verification test | vitest | 1 |
| TEST-018 | Model level configuration feature verification test | vitest | 1 |
| TEST-019 | Project initialization feature verification test | vitest | 1 |
| TEST-020 | Lint command verification test | vitest | 4 |
| TEST-021 | Check command verification test | vitest | 5 |
| TEST-022 | Build command verification test | vitest | 2 |
| TEST-023 | Impact command verification test | vitest | 1 |
| TEST-024 | Drift command verification test | vitest | 1 |
| TEST-025 | New command verification test | vitest | 1 |
| TEST-026 | Scaffold integration verification test (mermaid parsing, class-based generation) | vitest | 1 |
| TEST-027 | Global scanner and coverage checker verification test (OpenAPI, SQL DDL, relation coverage) | vitest | 17 |
| TEST-028 | Core lint rule factory verification test | vitest | 5 |
| TEST-029 | Core markdown exporter factory verification test | vitest | 1 |
| TEST-030 | Core schema and edge-type relation schema verification test | vitest | 3 |
| TEST-031 | YAML/JSON spec loader verification test | vitest | 3 |
| TEST-032 | CLI config loading verification test | vitest | 4 |
| TEST-033 | Insight provider verification test (spec relations to external edges) | vitest | 3 |
| TEST-034 | Edge vocabulary verification test (verifiedBy / verifies categories) | vitest | 2 |
| TEST-035 | Scaffold template registry verification test (base template resolution) | vitest | 2 |
| TEST-036 | Scaffold model generator verification test (no checker generation) | vitest | 3 |
| TEST-037 | Audit report formatting verification test | vitest | 1 |
| TEST-038 | Impact explanation context builder verification test | vitest | 1 |
| TEST-039 | Model renderer verification test | vitest | 3 |
| TEST-040 | Relation level constraint and cycle detection verification test | vitest | 2 |
| TEST-041 | Convert command verification test | vitest | 1 |
| TEST-042 | Model-declared externalChecker and coverageChecker verification test | vitest | 2 |
| TEST-043 | Machine-readable build artifact verification test (the JSON of the exporters, reference resolution graph) | vitest | 3 |
| TEST-044 | Model-declared lint rule verification test | vitest | 1 |
| TEST-045 | Check command source filtering verification test | vitest | 2 |
| TEST-050 | Scan diagnostic severity and opt-in deep validation verification test | vitest | 7 |
| TEST-051 | Absent spec ID warning verification test | vitest | 3 |
| TEST-070 | Common lint item verification test | vitest | 4 |
| TEST-071 | Core-provided test verification logic test | vitest | 1 |
| TEST-072 | External SSOT reference interface test | vitest | 1 |
| TEST-073 | External SSOT constraint check test | vitest | 2 |
| TEST-074 | External SSOT path configuration test | vitest | 1 |
| TEST-060 | Model-integrated external SSOT check verification test (declared checkers and source path resolution) | vitest | 2 |
| TEST-061 | CLI test traceability verification test (command coverage, TestRef linkage, definition consistency) | vitest | 3 |
| TEST-062 | Repository invariant verification test (retired checker locations, TypeScript settings, suite wiring) | vitest | 7 |
| TEST-063 | Insights command verification test (ExternalInsight JSON export) | vitest | 2 |
| TEST-064 | Drift verification test over the machine-readable artifacts (specs/) | vitest | 1 |
| TEST-080 | LLM-backed command verification test (prompt construction, --show-prompt, report format, proposed link schema) | vitest | 5 |
| TEST-081 | Command performance verification test at the declared requirement, file and entity scale | vitest | 1 |
| TEST-082 | Per-target LLM review verification test (declaration, context, packet hash, judge, credentials, output schema, incremental runs, verifier, records, lint gate, emit/ingest, rebaseline) | vitest | 15 |
| TEST-083 | Contract value check verification test (values outside what cli-contract.yaml declares are rejected before a command runs) | vitest | 1 |
| TEST-084 | SSOT Contracts engine verification test (speckeeper ssot gives the output, exit code and written files of ssot-contracts; speckeeper/ssot is the library of the engine) | vitest | 1 |
| TEST-085 | Pass and fail verification test of the check and lint commands (coverage threshold, scan targets, schema validation of TypeScript specs, deep validation of OpenAPI matches) | vitest | 6 |
| TEST-086 | Check and impact with requirements written as SSOT Instances | vitest | 1 |
| TEST-087 | Contracts of requirements and terms that the package ships | vitest | 1 |
| TEST-088 | The shipped types of the requirements, the design items, the decisions and the explanations | vitest | 14 |
| TEST-089 | check: the fragments of the sources and the IDs they name | vitest | 17 |
| TEST-090 | The languages of the files, the IDs of the fragments and the mark of a generated file | vitest | 5 |
| TEST-091 | The lists of the annotations, the settings ssot and the requirements through the design items | vitest | 7 |
| TEST-092 | check: the coverage by language and the ties of the test results | vitest | 9 |
| TEST-093 | check: values, documents and use cases of the SSOT | vitest | 7 |
| TEST-094 | The text outside the embedoc marker blocks | vitest | 1 |
| TEST-095 | The embed ssot_text of embedoc | vitest | 2 |
| TEST-096 | review: the context ssot-trace | vitest | 2 |
| TEST-097 | The reading shared by the scanners of the fragments | vitest | 1 |
| TEST-098 | The fragments of TypeScript and JavaScript | vitest | 1 |
| TEST-099 | The fragments of Go | vitest | 1 |
| TEST-100 | The fragments of Rust | vitest | 1 |
| TEST-101 | The fragments of shell | vitest | 1 |
| TEST-102 | The fragments of Python | vitest | 1 |
| TEST-103 | The fragments of PHP | vitest | 1 |
| TEST-104 | The fragments of Swift | vitest | 1 |
| TEST-105 | The fragments of C | vitest | 1 |
| TEST-106 | The 0.22.0 checks added after the first record: the helpers of the tests, @implements of a requirement, the acceptance criteria apart, the implementation marks of md, the closed schemas and the fields of the config | vitest | 3 |
| TEST-107 | The acceptance criteria apart from the items | vitest | 6 |
| TEST-108 | The implementation marks of md | vitest | 1 |
| TEST-109 | A field that the Contract of an item does not declare | vitest | 1 |
| TEST-110 | The mistakes in the config: fields that are not known, and values of another form | vitest | 1 |
| TEST-111 | The annotation source of the global scan | vitest | 1 |
| TEST-112 | The flowchart that scaffold reads | vitest | 1 |
| TEST-113 | The form of the spec data that scaffold writes | vitest | 1 |
| TEST-114 | The bundle of the CLI in a folder without the optional packages | vitest | 2 |
| TEST-115 | The design of speckeeper checked by ssot-contracts | vitest | 2 |
| TEST-116 | The records of the violations and the generated files of the design of speckeeper | vitest | 1 |
| TEST-117 | The examples of the README | vitest | 2 |
| TEST-118 | The embed test_example | vitest | 1 |
| TEST-119 | The records of the review as the fingerprints of the requirements, their code and their tests | vitest | 4 |
| TEST-120 | The npm package, and the checks and the templates generated from the contracts | vitest | 5 |
| TEST-121 | The update of the lockfiles for npm audit | vitest | 1 |
| TEST-122 | The expansion of a path pattern | vitest | 1 |
| TEST-123 | The shared vocabulary of the package entry | vitest | 1 |
| TEST-124 | The embed that writes a generated file into a document | vitest | 1 |
| TEST-125 | The embeds of the API and of the commands | vitest | 2 |
| TEST-126 | The names that the entries of the package keep, and the results of the relation functions | vitest | 1 |
| TEST-127 | The file and the line of a spec in the output of lint and check | vitest | 1 |
| TEST-128 | The examples of the input specification of scaffold | vitest | 1 |
| TEST-129 | The fingerprints of the fragments | vitest | 3 |
| TEST-130 | The fingerprints of what an item of the SSOT promises | vitest | 1 |
| TEST-131 | The hash of a value and the one text of it | vitest | 1 |
| TEST-132 | check: each kind of failure of ssot by its code, each with a sample of its fault | vitest | 1 |
| TEST-133 | check: the commit and the artifact that the test results are of | vitest | 1 |
| TEST-134 | check: the same result as JSON | vitest | 1 |
| TEST-135 | impact: from a place in the code and from the name of a test | vitest | 1 |
| TEST-136 | check: the records and the methods of the acceptance criteria | vitest | 1 |
| TEST-137 | check: the fields of a requirement (derived, acceptsInput, basis) | vitest | 3 |
| TEST-138 | check: the items that exclude each other | vitest | 1 |
| TEST-139 | check: the values that the code of an item holds | vitest | 1 |
| TEST-140 | check: the pairs of requirements without a relation | vitest | 1 |
| TEST-141 | The imports that a fragment uses | vitest | 1 |
| TEST-142 | What check says of the verification of the requirements: what is a change of one, its premises, the results of its tests and the settings | vitest | 7 |
| TEST-143 | check: the contradictions that a reader found between two requirements | vitest | 1 |
| TEST-144 | The packets of the verification, their answers, and the reason of a change of a requirement | vitest | 5 |
| TEST-145 | The JSON of a command when the code of the project writes to stdout | vitest | 2 |
| TEST-146 | The roles, those that one must not hold together, and the checked signatures of the evidence | vitest | 3 |
| TEST-147 | What a requirement lacks under a policy: the state, the evidence and the signatures, without a project | vitest | 4 |
| TEST-148 | The files of the evidence, the text of a signature and the values of a state | vitest | 2 |
| TEST-149 | The evidence and the state in the commands check, review --emit and review ingest | vitest | 4 |
| TEST-150 | The code that a requirement rests on, in TypeScript and JavaScript | vitest | 2 |
| TEST-151 | What is reached in a graph of what the code uses | vitest | 1 |

---

## TEST-003: Config file loading utility verification test

### Test Source

- **Path**: `test/utils/config-loader.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- USABILITY-002
- CONFIG-2
- CONFIG-3

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| USABILITY-002-01 | `default config|no config file` | Default config test |
| CONFIG-2-01 | `the folder the paths of a config are relative to` | - |
| CONFIG-3-01 | `loadConfig rejects a config that exists but cannot be loaded` | - |

---

## TEST-004: File writing utility verification test

### Test Source

- **Path**: `test/utils/file-writer.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- BUILD-300

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| BUILD-300-01 | `write.*file|file.*writ` | File output test |

---

## TEST-018: Model level configuration feature verification test

### Test Source

- **Path**: `test/core/model-level.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- COMMON-104

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-104-08 | `COMMON-104-08.*modelLevel configuration` | modelLevel setting test |
| COMMON-104-08 | `COMMON-104-08 reports a relation whose target level the modelLevel of the models does not allow` | The modelLevel of the models drives lint's relation level check |
| COMMON-104-09 | `COMMON-104-09.*level.*property` | level property retrieval test |
| COMMON-104-01 | `COMMON-104-08: Can set modelLevel to L0 on model class` | - |

---

## TEST-019: Project initialization feature verification test

### Test Source

- **Path**: `test/cli/init.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- COMMON-105

### Implemented Command

- CMD-INIT

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-105-01 | `COMMON-105-01.*creates design/` | Design directory creation test |
| COMMON-105-02 | `COMMON-105-02.*speckeeper.config.ts` | Config file generation test |
| COMMON-105-03 | `COMMON-105-03.*package.json` | Package.json generation test |
| COMMON-105-04 | `COMMON-105-04.*tsconfig.json` | tsconfig.json generation test |
| COMMON-105-05 | `COMMON-105-05.*model definitions` | Model definitions generation test |
| COMMON-105-06 | `COMMON-105-06.*sample specification` | Sample specification generation test |
| COMMON-105-07 | `COMMON-105-07.*speckeeper lint` | Generated project lint test |
| COMMON-105-08 | `COMMON-105-08.*typecheck` | Generated project typecheck test |
| COMMON-105-09 | `COMMON-105-09.*--force` | Force overwrite test |
| COMMON-105-10 | `COMMON-105-10.*skips package.json` | Skip existing package.json test |
| FR-035-01 | `creates design/_models/ directory` | - |

---

## TEST-020: Lint command verification test

### Test Source

- **Path**: `test/cli/lint.test.ts`
- **Framework**: vitest

### Verified Requirements

- LINT-400
- LINT-401
- LINT-402
- TRANSPARENCY-007

### Implemented Command

- CMD-LINT

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| LINT-402-01 | `LINT-402-01 fails the run on warnings when strict is set, and only then` | --strict fails the run on warnings |
| LINT-400-01 | `LINT-400-01 verifies ID uniqueness across models and fails the run` | The lint command runs the common lint items over the whole design |
| LINT-401-01 | `LINT-401-01.*lintAll.*exits.*code 1` | Error-severity results trigger exit(1) |
| LINT-401-03 | `LINT-401-03.*exits.*code 1.*error message` | Ref-exists error triggers exit and output |
| LINT-402-01 | `LINT-402-01.*lintAll.*outputs warning` | Warnings output without exit |
| LINT-402-03 | `LINT-402-03.*rule ID, message, and target ID` | Lint output carries the rule ID, message, and target ID |
| LINT-403-01 | `lint --format github writes one workflow command a finding` | - |
| TRANSPARENCY-007-02 | `TRANSPARENCY-007-02 lint names the file and the line of a spec that a YAML file holds` | - |
| TRANSPARENCY-007-03 | `TRANSPARENCY-007-03 lint names the field of a spec written in TypeScript, which has no file` | - |
| FR-030-01 | `LINT-400-01 verifies (ID uniqueness|reference integrity|orphan elements and the phase gate|circular references)` | - |

---

## TEST-021: Check command verification test

### Test Source

- **Path**: `test/cli/check.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-104
- CHECK-602
- CHECK-603
- CHECK-604
- TRANSPARENCY-007

### Implemented Command

- CMD-CHECK

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-104-05 | `COMMON-104-05.*only models with externalChecker` | externalChecker is optional per model |
| CHECK-602-01 | `CHECK-602-01.*check.*consistency` | Check runs external SSOT check |
| CHECK-602-04 | `CHECK-602-04.*skips.*without external` | Skips models without external source |
| CHECK-603-03 | `CHECK-603-03.*exits.*code 1.*outputs.*error` | Outputs error/warning messages and exits |
| CHECK-603-04 | `CHECK-602-01.*check runs external SSOT consistency check for all models` | Models carrying an externalChecker are detected and run |
| CHECK-604-01 | `runs coverage checks when --coverage option is specified` | --coverage runs the coverage verification |
| CHECK-604-03 | `runs coverage checks when --coverage option is specified` | Models carrying a coverageChecker are detected and run |
| TRANSPARENCY-007-03 | `TRANSPARENCY-007-03 check prints the field that the message does not name, and the file of the spec` | - |

---

## TEST-022: Build command verification test

### Test Source

- **Path**: `test/cli/build.test.ts`
- **Framework**: vitest

### Verified Requirements

- BUILD-300
- BUILD-301

### Implemented Command

- CMD-BUILD

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| BUILD-300-01 | `BUILD-300-01.*exporter\.single.*batchWriteFiles` | Calls exporter and passes to batchWriteFiles |
| BUILD-301-05 | `BUILD-301-05.*exporter\.single.*identical arguments` | Same arguments on repeated builds |

---

## TEST-023: Impact command verification test

### Test Source

- **Path**: `test/cli/impact.test.ts`
- **Framework**: vitest

### Verified Requirements

- IMPACT-700

### Implemented Command

- CMD-IMPACT

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| IMPACT-700-01 | `IMPACT-700-01.*target info.*analysis phase` | Reaches analysis phase for valid ID |
| IMPACT-700-03 | `IMPACT-700-03.*depth value.*--depth` | Outputs depth from --depth option |
| IMPACT-700-04 | `IMPACT-700-04.*impacted specs, components, and documents` | Output lists the impacted specs with their model type and depth |
| IMPACT-701-03 | `IMPACT-701-03 follows relations in both directions by default` | - |
| FR-018-01 | `FR-018-01 lists the code and the tests of a requirement` | - |
| FR-032-01 | `IMPACT-700-04 displays impacted specs, components, and documents with their model type` | - |

---

## TEST-024: Drift command verification test

### Test Source

- **Path**: `test/cli/drift.test.ts`
- **Framework**: vitest

### Verified Requirements

- DRIFT-500

### Implemented Command

- CMD-DRIFT

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| DRIFT-500-01 | `DRIFT-500-01.*No drift detected.*content match` | No drift when content matches |
| DRIFT-500-02 | `DRIFT-500-02.*exits.*code 1.*failOnDrift` | Exits with code 1 on failOnDrift |
| DRIFT-500-03 | `DRIFT-500-03.*prompting to regenerate and commit` | Drift output prompts to regenerate and commit |

---

## TEST-025: New command verification test

### Test Source

- **Path**: `test/cli/new.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-104

### Implemented Command

- CMD-NEW

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-104-06 | `COMMON-104-01.*model types the config registers` | Element types are the models the config registers |
| COMMON-112-01 | `the ID follows the model prefix and the existing elements` | - |
| FR-035-02 | `the ID follows the model prefix and the existing elements` | - |

---

## TEST-026: Scaffold integration verification test (mermaid parsing, class-based generation)

### Test Source

- **Path**: `test/scaffold/integration.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-106

### Implemented Command

- CMD-SCAFFOLD

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-106-01 | `base template.*core factory|generated models.*base template` | Artifact class generates from base template |
| COMMON-106-03 | `SR.*FR.*NFR.*map to requirement.*de-duplicated` | Same-class node aggregation into single model file |
| COMMON-106-05 | `de-duplicated model files.*spec data` | Model file generation with naming conventions |

---

## TEST-027: Global scanner and coverage checker verification test (OpenAPI, SQL DDL, relation coverage)

### Test Source

- **Path**: `test/core/dsl/checkers.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-107
- CHECK-600
- CHECK-601
- CHECK-604
- CHECK-1001
- CHECK-1002
- CHECK-1004
- CHECK-1005
- CHECK-1006
- CHECK-1009
- CHECK-1011
- CHECK-1012
- CHECK-1013
- CHECK-1015
- CHECK-1016
- CHECK-607
- CHECK-608

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-107-05 | `computes coverage from relations` | Relation-based coverage checker factory |
| CHECK-600-01 | `scans OpenAPI source and returns matches` | Existence check against an external artifact |
| CHECK-600-02 | `warns on parameter type mismatch` | Type check against an external artifact |
| CHECK-601-01 | `scans DDL source and returns matches` | Existence category of the consistency check |
| CHECK-601-02 | `warns on narrower type` | Type category of the consistency check |
| CHECK-604-04 | `computes coverage from relations` | Coverage rate calculation |
| CHECK-604-05 | `computes coverage from relations` | Uncovered items are listed |
| CHECK-1001-01 | `finds spec ID via operationId` | YAML OpenAPI file is parsed |
| CHECK-1001-02 | `parses JSON format OpenAPI file` | JSON OpenAPI file is parsed |
| CHECK-1002-01 | `finds spec ID via operationId` | Spec ID resolved through operationId |
| CHECK-1002-02 | `finds spec ID via path segment` | Spec ID resolved through a path segment |
| CHECK-1002-03 | `finds spec ID via schema name` | Spec ID resolved through a schema name |
| CHECK-1002-04 | `finds spec ID via x-spec-id extension` | Spec ID resolved through the x-spec-id extension |
| CHECK-1004-02 | `warns on method mismatch` | HTTP method mismatch warning |
| CHECK-1005-03 | `compares response property types by containment` | Type comparison uses containment |
| CHECK-1006-01 | `warns on method mismatch` | Warning for a wrong HTTP method |
| CHECK-1006-02 | `warns when parameter is missing` | Warning for a missing request parameter |
| CHECK-1006-03 | `warns when response property is missing` | Warning for a missing response property |
| CHECK-1006-04 | `warns on parameter type mismatch` | Warning for a type mismatch |
| CHECK-1009-01 | `finds existing table` | DDL parsed with node-sql-parser |
| CHECK-1009-02 | `finds existing columns` | Table and column names are extracted |
| CHECK-1011-01 | `warns when column is missing` | Warning for a missing column |
| CHECK-1012-01 | `leaves the type check off unless checkTypes opts in` | Type check is opt-in through checkTypes |
| CHECK-1012-02 | `accepts wider type` | Wider DDL type is accepted |
| CHECK-1012-03 | `warns on narrower type` | Narrower DDL type warns |
| CHECK-1013-02 | `warns when column is missing` | Missing column warning |
| CHECK-1013-03 | `warns on narrower type` | Type mismatch warning |
| CHECK-1015-01 | `falls back to regex parsing when node-sql-parser rejects the file` | Regex fallback runs when the SQL parser fails |
| CHECK-1016-01 | `scans OpenAPI source and returns matches` | OpenAPI checker runs file, parse, verify |
| CHECK-1016-02 | `scans DDL source and returns matches` | SQL checker runs file, parse, verify |
| CHECK-607-01 | `transitively covers target when all sources are covered` | - |
| CHECK-608-01 | `matches DDL table via lookup key instead of spec ID` | - |
| FR-031-01 | `scans (OpenAPI|DDL) source and returns matches` | - |
| FR-031-02 | `CHECK-1004, CHECK-1005, CHECK-1006: runDeepValidation \(OpenAPI\)` | - |
| FR-031-02 | `CHECK-1011, CHECK-1012, CHECK-1013: runDeepValidation \(DDL\)` | - |

---

## TEST-028: Core lint rule factory verification test

### Test Source

- **Path**: `test/core/dsl/lint-rules.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-101
- COMMON-107
- LINT-400
- LINT-401
- LINT-402

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-101-02 | `supports custom pattern` | ID convention is enforced by a configurable pattern |
| COMMON-107-01 | `returns true when field is empty string` | - |
| COMMON-107-01 | `returns true when array is empty` | - |
| COMMON-107-01 | `returns false for valid ID FR-001` | - |
| COMMON-107-01 | `returns true when a child does not follow parent ID` | Core provides the generic lint rule factories |
| COMMON-107-06 | `only custom rule triggers on spec that passes factory rules` | Custom rules coexist with the core factories |
| LINT-400-02 | `factory and custom rules detect violations independently` | Model-specific custom lint rules execute |
| LINT-401-02 | `returns true for invalid ID FR-1` | ID convention violation is detected |
| LINT-402-02 | `uses provided severity` | Severity is settable on a custom rule |

---

## TEST-029: Core markdown exporter factory verification test

### Test Source

- **Path**: `test/core/dsl/exporters.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-107

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-107-02 | `generates single markdown with title, meta, and sections` | Core provides the declarative markdown exporter factories |

---

## TEST-030: Core schema and edge-type relation schema verification test

### Test Source

- **Path**: `test/core/dsl/schema.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-107
- IMPACT-701
- IMPACT-703

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-107-03 | `can be extended with additional fields` | Common schema base is extended by models |
| IMPACT-701-01 | `accepts optional relations` | Relations are declared through the relations property |
| IMPACT-703-01 | `parses valid implements relation` | Edge-type-specific schema carries additional properties |
| IMPACT-703-03 | `parses valid verifiedBy relation` | Edge-type-specific schemas ship with core |

---

## TEST-031: YAML/JSON spec loader verification test

### Test Source

- **Path**: `test/core/yaml-loader.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-104
- EXTENSIBILITY-004
- TRANSPARENCY-007

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-104-02 | `throws on schema validation failure with helpful message` | Runtime validation runs through the Zod schema |
| EXTENSIBILITY-004-01 | `loads single-model YAML` | A model defined by inheriting the base class is usable |
| TRANSPARENCY-007-01 | `throws on schema validation failure with helpful message` | Error message carries the spec ID |
| TRANSPARENCY-007-02 | `TRANSPARENCY-007-02.*file path and the line number` | Parse error message carries the file path and the line number |
| TRANSPARENCY-007-03 | `throws on schema validation failure with helpful message` | Error message carries the offending field name |
| FR-039-02 | `EXTENSIBILITY-005: loadYamlDir` | - |

---

## TEST-032: CLI config loading verification test

### Test Source

- **Path**: `test/cli/config-load.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-104
- EXTENSIBILITY-004
- EXTENSIBILITY-005
- COMPATIBILITY-009

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-104-07 | `loads the project scaffolded by init` | Registered models become lint targets |
| EXTENSIBILITY-004-03 | `loads the project scaffolded by init` | Models registered in the config become command targets |
| EXTENSIBILITY-005-01 | `loads the project scaffolded by init, whose config imports the design modules` | TypeScript DSL input is loaded |
| COMPATIBILITY-009-01 | `applies a config written with defineConfig imported from the package entry` | Package entry is consumed through an import statement |
| CONFIG-2-01 | `a command run in a folder below the config file` | - |
| CONFIG-3-01 | `fails without a success line when the config has a syntax error` | - |
| LINT-403-01 | `writes the whole -f json report into a pipe when lint fails` | - |
| FR-039-02 | `a command run in a folder below the config file` | - |
| FR-040-01 | `a command run in a folder below the config file` | - |
| FR-058-01 | `succeeds when no config file exists` | - |

---

## TEST-033: Insight provider verification test (spec relations to external edges)

### Test Source

- **Path**: `test/external/insight-provider.test.ts`
- **Framework**: vitest

### Verified Requirements

- IMPACT-700
- IMPACT-701
- IMPACT-704

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| IMPACT-700-02 | `converts spec relations to ExternalEdge with spec_relation evidence` | Relations between models are tracked as associations |
| IMPACT-704-01 | `filters edges by changedFiles` | Relations feed the impact analysis graph |

---

## TEST-034: Edge vocabulary verification test (verifiedBy / verifies categories)

### Test Source

- **Path**: `test/scaffold/edge-vocabulary.test.ts`
- **Framework**: vitest

### Verified Requirements

- IMPACT-702
- COMMON-109

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| IMPACT-702-01 | `contains verifiedBy as check category` | verifiedBy is a check-category relation type |
| IMPACT-702-03 | `warns when verifiedBy is speckeeper` | speckeeper to speckeeper verifiedBy warns |
| IMPACT-702-02 | `IMPACT-702-02 resolves verifies from test code to implementation code` | verifies carries the test to implementation direction |
| IMPACT-702-04 | `IMPACT-702-04 resolves both an implements and a verifiedBy edge of one source node` | One source node carries both edges and each is resolved on its own |
| IMPACT-702-05 | `contains verifies as external category` | verifies is traceability only, not a checker target |
| COMMON-109-01 | `falls back to relatedTo for unknown label on speckeeper edge` | - |

---

## TEST-035: Scaffold template registry verification test (base template resolution)

### Test Source

- **Path**: `test/scaffold/template-registry.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-106
- COMMON-110

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-106-04 | `uses base when no classes provided` | Classless node falls back to the base template |
| COMMON-106-06 | `resolves unknown class to base template` | No fixed node ID to template mapping remains |
| COMMON-106-07 | `resolves logical-entity class to base with correct names` | Level, name and filename are derived, not registered |
| COMMON-106-09 | `resolves any class to base template with correct name derivation` | Only the base template remains |
| COMMON-110-01 | `subgraph level inference` | - |

---

## TEST-036: Scaffold model generator verification test (no checker generation)

### Test Source

- **Path**: `test/scaffold/model-generator.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-106
- CHECK-605
- IMPACT-703

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-106-02 | `deduplicates nodes with the same template class` | Same-class nodes aggregate into one model file |
| COMMON-106-08 | `does not generate externalChecker code` | No fixed external node to checker mapping remains |
| CHECK-605-01 | `emits no _checkers/ file for any edge category` | Scaffold generates no _checkers/ directory |
| IMPACT-703-02 | `IMPACT-703-02 names the implements target and points at the config binding` | A check edge produces checker binding guidance, not checker code |

---

## TEST-037: Audit report formatting verification test

### Test Source

- **Path**: `test/agents/formatter.test.ts`
- **Framework**: vitest

### Verified Requirements

- LLM-1100

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| LLM-1100-02 | `formats findings with severity icons` | Report findings carry severity and affected spec ID |
| LLM-1100-04 | `respects failOn=warning threshold` | failOn controls the exit code threshold |

---

## TEST-038: Impact explanation context builder verification test

### Test Source

- **Path**: `test/agents/context-builder.test.ts`
- **Framework**: vitest

### Verified Requirements

- LLM-1102

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| LLM-1102-01 | `wraps stdin JSON in context` | Impact analysis JSON from stdin is read into the prompt context |

---

## TEST-039: Model renderer verification test

### Test Source

- **Path**: `test/core/model-render.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-104
- BUILD-301
- EXTENSIBILITY-004

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-104-04 | `COMMON-104-04, EXTENSIBILITY-004-02 lets each model class define its own output functions` | Model-specific renderers are declarable |
| BUILD-301-01 | `BUILD-301-01 exposes every renderer declared in the subclass` | Renderers are declared through the renderers property |
| BUILD-301-02 | `BUILD-301-02 renders through Model.render using the supplied RenderContext` | Rendering runs through the common Model.render interface |
| BUILD-301-03 | `BUILD-301-03 renders the same format differently per model class` | Rendering result depends on the model class |
| BUILD-301-04 | `BUILD-301-04 selects the renderer matching the requested format` | The format parameter selects the renderer |
| EXTENSIBILITY-004-02 | `EXTENSIBILITY-004-02 lets each model class define its own output functions` | Each model defines its own renderers |
| FR-043-01 | `BUILD-301-04 selects the renderer matching the requested format` | - |
| FR-043-02 | `FR-043-02 returns the same text when it is called twice with the same input` | - |

---

## TEST-040: Relation level constraint and cycle detection verification test

### Test Source

- **Path**: `test/core/relation.test.ts`
- **Framework**: vitest

### Verified Requirements

- LINT-401
- IMPACT-701

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| LINT-401-04 | `LINT-401-04 detects a cycle and names every node on the cycle path` | Circular references are detected |
| IMPACT-701-04 | `IMPACT-701-04 applies a different target-level constraint to each relation type` | Level constraints are defined per relation type |
| IMPACT-701-05 | `IMPACT-701-05 reports a level violation when source is not more concrete than target` | Level violations are detected |

---

## TEST-041: Convert command verification test

### Test Source

- **Path**: `test/cli/convert.test.ts`
- **Framework**: vitest

### Verified Requirements

- CONVERSION-1104

### Implemented Command

- CMD-CONVERT

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CONVERSION-1104-01 | `CONVERSION-1104-01 writes YAML carrying the model id and every spec of the module` | SpecModule file converts to equivalent YAML |
| CONVERSION-1104-02 | `CONVERSION-1104-02 writes next to the source file with the extension replaced` | Output defaults to the source filename with .yaml |
| CONVERSION-1104-03 | `CONVERSION-1104-03 writes to the path given by output and not to the default path` | output selects a custom output path |
| CONVERSION-1104-04 | `CONVERSION-1104-04 prints the YAML and leaves no output file behind` | dry-run previews without writing |
| FR-035-03 | `CONVERSION-1104-01 writes YAML carrying the model id and every spec of the module` | - |

---

## TEST-042: Model-declared externalChecker and coverageChecker verification test

### Test Source

- **Path**: `test/core/model-checkers.test.ts`
- **Framework**: vitest

### Verified Requirements

- CHECK-603
- CHECK-604

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CHECK-603-01 | `CHECK-603-01 resolves the external source path from the declared checker` | externalChecker is settable in the model definition |
| CHECK-603-02 | `CHECK-603-02 returns the declared errors when the external data misses the spec` | Declared check logic runs against the target data |
| CHECK-604-02 | `CHECK-604-02 runs the declared checker against the model registry` | coverageChecker interface is defined on the model class |

---

## TEST-043: Machine-readable build artifact verification test (the JSON of the exporters, reference resolution graph)

### Test Source

- **Path**: `test/cli/build-specs.test.ts`
- **Framework**: vitest

### Verified Requirements

- BUILD-300
- BUILD-302
- EXPORT-800

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| BUILD-300-02 | `BUILD-300-02 writes every file under specsDir as machine-readable JSON` | Every artifact the build writes under specsDir parses as JSON |
| BUILD-302-01 | `BUILD-302-01.*places the JSON of an exporter under specs` | What an exporter of a model writes for the target specs is placed under specs/ |
| BUILD-302-02 | `BUILD-302-02.*reference resolution graph` | Reference resolution graph is written to specs/index.json |
| EXPORT-800-01 | `EXPORT-800-01.*aggregated JSON` | Aggregated JSON for machine processing is written on every build |
| FR-033-01 | `BUILD-302-01 keeps markdown exporters in docsDir` | - |

---

## TEST-044: Model-declared lint rule verification test

### Test Source

- **Path**: `test/core/model-lint.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-104

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-104-03 | `COMMON-104-03 runs the declared rules and reports the violated ones only` | Rules declared in the model definition run against the specs |
| FR-039-01 | `COMMON-104-03 runs the declared rules and reports the violated ones only` | - |

---

## TEST-045: Check command source filtering verification test

### Test Source

- **Path**: `test/cli/check-sources.test.ts`
- **Framework**: vitest

### Verified Requirements

- CHECK-602
- PORTABILITY-004

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| PORTABILITY-004-01 | `a pattern of sources that also names folders` | - |
| CHECK-602-02 | `CHECK-602-02 scans only the OpenAPI source when the type is openapi` | The type argument narrows the scanned sources to that type |
| CHECK-607-02 | `check --coverage fails when it measures nothing or too little` | - |
| FR-031-03 | `fails when transitive coverage is below the default 80% threshold` | - |

---

## TEST-050: Scan diagnostic severity and opt-in deep validation verification test

### Test Source

- **Path**: `test/core/dsl/checkers.test.ts`
- **Framework**: vitest

### Verified Requirements

- CHECK-1004
- CHECK-1005
- CHECK-1007
- CHECK-1008
- CHECK-1011
- CHECK-1014
- CHECK-1015

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CHECK-1004-01 | `leaves the method check off unless the mapper opts in` | A mapper without a method declaration runs no method check |
| CHECK-1005-01 | `leaves the parameter check off unless the mapper opts in` | A mapper without parameters runs no parameter check |
| CHECK-1005-02 | `leaves the response property check off unless the mapper opts in` | A mapper without response properties runs no property check |
| CHECK-1007-01 | `reports an error naming the missing OpenAPI file path` | A missing OpenAPI file is an error carrying the path |
| CHECK-1008-01 | `reports an error for an unparseable OpenAPI file` | Malformed OpenAPI YAML is an error |
| CHECK-1008-02 | `reports an error for an empty OpenAPI file` | An empty OpenAPI file is an error |
| CHECK-1011-02 | `skips the column check when the table is missing` | A missing table suppresses per-column warnings |
| CHECK-1014-01 | `reports an error naming the missing DDL file path` | A missing DDL file is an error carrying the path |
| CHECK-1015-02 | `emits a warning when DDL parsing falls back to regex` | The regex fallback reports the degradation as a warning |

---

## TEST-051: Absent spec ID warning verification test

### Test Source

- **Path**: `test/cli/check-sources.test.ts`
- **Framework**: vitest

### Verified Requirements

- CHECK-1003
- CHECK-1010
- CHECK-1013

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CHECK-1003-01 | `CHECK-1003-01 warns about an operation absent from the OpenAPI document` | A spec ID missing from the OpenAPI document warns by default |
| CHECK-1010-01 | `CHECK-1010-01, CHECK-1013-01 warns about a table absent from the DDL` | A spec-referenced table missing from the DDL warns by default |
| CHECK-1013-01 | `CHECK-1010-01, CHECK-1013-01 warns about a table absent from the DDL` | The missing table is reported as a warning |

---

## TEST-070: Common lint item verification test

### Test Source

- **Path**: `test/core/design-lint.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-101
- COMMON-102
- LINT-401
- IMPACT-701

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-101-01 | `COMMON-101-01 reports an id that more than one element declares` | An id declared by more than one element is an error |
| COMMON-101-03 | `COMMON-101-03 reports a relation whose target no model declares` | A relation target that resolves to nothing is an error |
| COMMON-101-04 | `COMMON-101-04 names every reference location left behind by an id change` | Every location still pointing at a changed id is reported |
| COMMON-102-01 | `COMMON-102-01 accepts REQ, HLD, LLD and OPS and orders them` | The phase vocabulary carries REQ, HLD, LLD and OPS in order |
| COMMON-102-02 | `COMMON-102-02 keeps the phase set on a model definition and verifies the gate against it` | A model definition carries a phase and the gate is verified |
| COMMON-102-03 | `COMMON-102-03 prohibits a TBD once the gate reaches its deadline phase` | A TBD is allowed before its deadline phase and prohibited at it |
| LINT-401-05 | `LINT-401-05 reports every slot left unresolved at the specified phase` | Every TBD still unresolved at the specified phase is reported |
| LINT-401-06 | `LINT-401-06 detects an element that takes part in no relation` | Orphan elements are detected |
| LINT-401-04 | `LINT-401-04 reports a cycle through one-way relations and names its path` | Lint reports a cycle through one-way relations |
| IMPACT-701-05 | `IMPACT-701-05 reports a relation whose source is not more concrete than its target` | Lint reports a relation the level constraint of its type does not allow |

---

## TEST-071: Core-provided test verification logic test

### Test Source

- **Path**: `test/core/dsl/test-verification.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-107

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-107-04 | `COMMON-107-04 finds the test files, checks spec ID references and parses results from the test file path` | Test file search, spec ID reference check and result parsing come from core |

---

## TEST-072: External SSOT reference interface test

### Test Source

- **Path**: `test/core/dsl/external-refs.test.ts`
- **Framework**: vitest

### Verified Requirements

- MODEL-200

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| MODEL-200-01 | `MODEL-200-01 provides a .* interface that targets its external SSOT` | APIRef, TableRef, IaCRef and BatchRef interfaces are provided |
| MODEL-200-02 | `MODEL-200-02 carries the file path and the identifier of the referenced target` | A reference carries the path and identifier of its target |
| MODEL-200-03 | `MODEL-200-03 associates a reference with a component and an entity` | A reference associates with related components and entities |
| FR-042-01 | `MODEL-200-01 provides a .* interface that targets its external SSOT` | - |
| FR-042-02 | `MODEL-200-02 carries the file path and the identifier of the referenced target` | - |

---

## TEST-073: External SSOT constraint check test

### Test Source

- **Path**: `test/core/constraint-check.test.ts`
- **Framework**: vitest

### Verified Requirements

- CHECK-600
- CHECK-601

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CHECK-600-03 | `CHECK-600-03 fails the check when a non-functional constraint is not satisfied` | A violated guardrail fails the external SSOT check |
| CHECK-601-03 | `CHECK-601-03 reports every declared constraint that the external object violates` | The constraint category reports every violated constraint |

---

## TEST-074: External SSOT path configuration test

### Test Source

- **Path**: `test/cli/external-ssot-paths.test.ts`
- **Framework**: vitest

### Verified Requirements

- MODEL-201

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| MODEL-201-01 | `MODEL-201-01 resolves the external SSOT from the paths declared in the config` | External SSOT paths are read from the config |

---

## TEST-060: Model-integrated external SSOT check verification test (declared checkers and source path resolution)

### Test Source

- **Path**: `test/cli/check-external-ssot.test.ts`
- **Framework**: vitest

### Verified Requirements

- CHECK-605
- CHECK-1017

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CHECK-605-02 | `CHECK-605-02 the registered models declare the verification logic themselves` | The registered models carry the verification logic in their own definitions |
| CHECK-605-03 | `CHECK-605-03 check reports exactly what the declared checkers report` | The check command reports only what the model-declared checkers produce |
| CHECK-1017-01 | `CHECK-1017-01 uses the path each spec configures` | A configured source path is the path the checker resolves |
| CHECK-1017-02 | `CHECK-1017-02 falls back to a hardcoded default when the spec configures no path` | Without a configured path the checker uses its hardcoded default |

---

## TEST-061: CLI test traceability verification test (command coverage, TestRef linkage, definition consistency)

### Test Source

- **Path**: `test/design/traceability.test.ts`
- **Framework**: vitest

### Verified Requirements

- TESTABILITY-012
- TESTABILITY-013
- TESTABILITY-014

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TESTABILITY-012-01 | `TESTABILITY-012-01 each CLI command the requirement names has a test file in test/cli/` | Every scoped CLI command has a test file under test/cli/ |
| TESTABILITY-012-02 | `TESTABILITY-012-02 describe/it names in test/cli/ mention the requirements the TestRef declares` | CLI test suites name the requirements their TestRef declares |
| TESTABILITY-012-03 | `TESTABILITY-012-03 statement coverage of the CLI command modules reaches the required percentage` | Measured statement coverage of the CLI command modules meets the threshold |
| TESTABILITY-013-01 | `TESTABILITY-013-01 every test file in test/cli/ is declared by a TestRef` | No CLI test file is left undeclared in design/test-refs.yaml |
| TESTABILITY-013-02 | `TESTABILITY-013-02 TestRefs link to command IDs via implementsCommand` | TestRef linkage to command IDs resolves and covers every commands test file |
| TESTABILITY-013-03 | `TESTABILITY-013-03 the declared TestRef check succeeds for every TestRef` | The TestRef checker reports no error for any declared TestRef |
| TESTABILITY-014-01 | `TESTABILITY-014-01 every command definition matches the contract and the generated program` | Command definitions agree with cli-contract.yaml and the generated program |
| TESTABILITY-013-04 | `TESTABILITY-013-04 every acceptance criterion the coverage checker targets is covered` | The coverage checker reports full coverage of the criteria it targets |

---

## TEST-062: Repository invariant verification test (retired checker locations, TypeScript settings, suite wiring)

### Test Source

- **Path**: `test/design/repo-invariants.test.ts`
- **Framework**: vitest

### Verified Requirements

- CHECK-605
- COMPATIBILITY-008
- TESTABILITY-015
- PORTABILITY-002
- PORTABILITY-003
- TESTABILITY-018
- SCOPE-005

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CHECK-605-04 | `CHECK-605-04 no speckeeper source file references the retired checker directory` | No source file mentions the retired checker directory |
| CHECK-605-05 | `CHECK-605-05 the checker template directory is removed and the core DSL holds the logic` | The checker template directory is gone and the core DSL directory exists |
| COMPATIBILITY-008-01 | `COMPATIBILITY-008-01 the project compiles on the required TypeScript version` | The installed compiler meets the required version and the project compiles |
| COMPATIBILITY-008-02 | `COMPATIBILITY-008-02 the compilation the check runs is a strict-mode compilation` | The compiler settings the check uses enable strict mode |
| TESTABILITY-015-01 | `TESTABILITY-015-01 every test file on disk is collected by exactly one configured suite` | No existing test file drops out of the configured suites |
| PORTABILITY-002-01 | `PORTABILITY-002 covers each declared Node.js line, and each one satisfies engines` | The matrix covers the declared Node.js line |
| PORTABILITY-002-02 | `PORTABILITY-002 covers each declared Node.js line, and each one satisfies engines` | The matrix covers the declared Node.js line |
| PORTABILITY-003-01 | `PORTABILITY-003 covers each declared operating system` | The matrix covers the declared operating system |
| PORTABILITY-003-02 | `PORTABILITY-003 covers each declared operating system` | The matrix covers the declared operating system |
| SCOPE-005-01 | `SCOPE-005 names the standard and the tool of NFR-001 in no message, no command and no page of the user` | No output and no page for the user names the standard or the tool that the level of the verification is compared with |
| NFR-003-02 | `PORTABILITY-002 covers each declared Node.js line, and each one satisfies engines` | - |
| NFR-003-03 | `COMPATIBILITY-008: TypeScript compatibility` | - |
| NFR-012-01 | `PORTABILITY-003 covers each declared operating system` | - |
| NFR-004-01 | `TESTABILITY-015-01 CI runs both configured suites` | - |
| NFR-004-01 | `TESTABILITY-018: the sources are checked by the rules of eslint` | - |

---

## TEST-063: Insights command verification test (ExternalInsight JSON export)

### Test Source

- **Path**: `test/cli/insights.test.ts`
- **Framework**: vitest

### Verified Requirements

- IMPACT-701
- EXPORT-800

### Implemented Command

- CMD-INSIGHTS

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| IMPACT-704-01 | `outputs ExternalInsight JSON to stdout` | - |
| FR-041-01 | `outputs ExternalInsight JSON to stdout` | - |

---

## TEST-064: Drift verification test over the machine-readable artifacts (specs/)

### Test Source

- **Path**: `test/cli/drift-specs.test.ts`
- **Framework**: vitest

### Verified Requirements

- DRIFT-500

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| DRIFT-500-01 | `DRIFT-500-01 detects a hand-edited entity JSON Schema under specs/` | A hand-edited machine-readable artifact is detected as drift |
| FR-033-02 | `DRIFT-500-01 detects a hand-edited markdown document under docs/` | - |

---

## TEST-080: LLM-backed command verification test (prompt construction, --show-prompt, report format, proposed link schema)

### Test Source

- **Path**: `test/cli/llm-commands.test.ts`
- **Framework**: vitest

### Verified Requirements

- LLM-1100
- LLM-1101
- LLM-1102
- LLM-1103
- LLM-1211

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| LLM-1100-01 | `LLM-1100-01 builds the prompt from every registered spec` | The prompt carries every registered spec |
| LLM-1100-03 | `LLM-1100-03 audit-requirements --show-prompt prints the prompt and calls no LLM` | show-prompt returns the prompt and reaches no runtime |
| LLM-1100-05 | `LLM-1100-05 renders a distinct report for each --report-format value` | Each report format renders its own output |
| LLM-1101-01 | `LLM-1101-01 analyses every declared spec and lists the relations already present` | Trace link analysis spans every declared spec |
| LLM-1101-02 | `LLM-1101-02 requires source, target, relation type and confidence on every proposed link` | The proposed link schema requires the four fields |
| LLM-1101-03 | `LLM-1101-03 propose-trace-links --show-prompt prints the prompt and calls no LLM` | show-prompt returns the prompt and reaches no runtime |
| LLM-1102-02 | `LLM-1102-02 reports an explanation that has no findings, and shows the explanation` | The text report carries the explanation, with or without findings |
| LLM-1102-03 | `LLM-1102-03 explain-impact --show-prompt prints the prompt and calls no LLM` | show-prompt returns the prompt and reaches no runtime |
| LLM-1211-01 | `LLM-1211-01 audit-requirements executes its task through @aaac/runtime executeTask` | The LLM command runs on @aaac/runtime executeTask |
| LLM-1211-01 | `LLM-1211-01 --log-file reaches the runtime from the command line` | The progress log option reaches the runtime |
| LLM-1103-01 | `LLM-1103-01 narrows the prompt to the specs named on the command line` | Only the named specs reach the prompt |
| LLM-1103-03 | `LLM-1103-03 propose-acceptance-criteria --show-prompt prints the prompt and calls no LLM` | show-prompt returns the prompt and reaches no runtime |
| LLM-1105-01 | `the LLM commands end a configuration error with the exit 2 the contract declares` | - |
| LLM-1106-01 | `a task whose input is all in its prompt gets no tool` | - |
| FR-037-01 | `LLM-1101-02 requires source, target, relation type and confidence on every proposed link` | - |
| FR-037-01 | `LLM-1103-01 narrows the prompt to the specs named on the command line` | - |
| FR-037-01 | `LLM-1211-01 audit-requirements executes its task` | - |
| FR-037-01 | `LLM-1102-02 reports an explanation that has no findings` | - |

---

## TEST-081: Command performance verification test at the declared requirement, file and entity scale

### Test Source

- **Path**: `test/cli/performance.test.ts`
- **Framework**: vitest

### Verified Requirements

- PERFORMANCE-001

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| PERFORMANCE-001-01 | `PERFORMANCE-001-01 runs lint, build and drift within the budget at the declared requirement scale` | lint, build and drift stay within the declared budget |
| PERFORMANCE-001-02 | `PERFORMANCE-001-02 runs check within the budget at the declared file scale` | check stays within the declared budget at the file scale |
| PERFORMANCE-001-03 | `PERFORMANCE-001-03 builds within the budget from an empty output directory` | A cold build stays within the declared budget |
| NFR-006-01 | `PERFORMANCE-001: command performance at the declared scale` | - |
| NFR-006-02 | `PERFORMANCE-001: command performance at the declared scale` | - |

---

## TEST-082: Per-target LLM review verification test (declaration, context, packet hash, judge, credentials, output schema, incremental runs, verifier, records, lint gate, emit/ingest, rebaseline)

### Test Source

- **Path**: `test/cli/review.test.ts`
- **Framework**: vitest

### Verified Requirements

- REVIEW-1213
- REVIEW-1200
- REVIEW-1201
- REVIEW-1202
- REVIEW-1203
- REVIEW-1204
- REVIEW-1205
- REVIEW-1206
- REVIEW-1207
- REVIEW-1208
- REVIEW-1209
- REVIEW-1210
- REVIEW-1212
- RELIABILITY-016
- RELIABILITY-017

### Implemented Command

- CMD-REVIEW

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| REVIEW-1210-01 | `REVIEW-1210-01 writes and reads an absolute --emit directory where it points, not under the project` | writes and reads an absolute --emit directory where it points, not under the project |
| REVIEW-1210-01 | `REVIEW-1210-01 reads a relative ingest directory from the working directory, as --emit writes it` | reads a relative ingest directory from the working directory, as --emit writes it |
| REVIEW-1203-04 | `REVIEW-1203-04 records the cached input too, and --dry-run estimates from the whole usage` | records the cached input too, and --dry-run estimates from the whole usage |
| REVIEW-1206-02 | `REVIEW-1206-02 estimates a check without records from the text, counting a non-ASCII character as a token, and says so` | estimates a check without records from the text, counting a non-ASCII character as a token, and says so |
| REVIEW-1204-04 | `REVIEW-1204-04 finds an expired login before judging, says how to log in again, and skips` | finds an expired login before judging, says how to log in again, and skips |
| REVIEW-1204-04 | `REVIEW-1204-04 tells how to log in again when the login is rejected while judging` | tells how to log in again when the login is rejected while judging |
| REVIEW-1203-05 | `REVIEW-1203-05 stops a judge that does not answer within the limit, keeps the records written, and exits 12` | stops a judge that does not answer within the limit, keeps the records written, and exits 12 |
| REVIEW-1203-05 | `REVIEW-1203-05 stops before judging when the judge does not answer the check call` | stops before judging when the judge does not answer the check call |
| REVIEW-1203-05 | `REVIEW-1203-05 rejects a time limit that is not a positive number` | rejects a time limit that is not a positive number |
| REVIEW-1203-06 | `REVIEW-1203-06 stops before judging when Node runs as x64 on Apple silicon, and says how to fix it` | stops before judging when Node runs as x64 on Apple silicon, and says how to fix it |
| REVIEW-1203-07 | `REVIEW-1203-07 runs the configured Claude Code executable, also on Apple silicon with an x64 Node` | runs the configured Claude Code executable, also on Apple silicon with an x64 Node |
| REVIEW-1213-01 | `REVIEW-1213-01 lists the rules in the packet and makes the record stale when a rule changes` | lists the rules in the packet and makes the record stale when a rule changes |
| REVIEW-1213-01 | `REVIEW-1213-01 rejects empty rules, a malformed rule and a code declared twice` | rejects empty rules, a malformed rule and a code declared twice |
| REVIEW-1213-02 | `REVIEW-1213-02 treats a code that is not a declared rule as a schema mismatch` | treats a code that is not a declared rule as a schema mismatch |
| REVIEW-1213-03 | `REVIEW-1213-03 records the severity of the rule, not one the judge gives` | records the severity of the rule, not one the judge gives |
| REVIEW-1213-03 | `REVIEW-1213-03 an ingested result takes its severity from the rule as well` | an ingested result takes its severity from the rule as well |
| REVIEW-1213-04 | `REVIEW-1213-04 a check without rules lets the judge choose the code and the severity` | a check without rules lets the judge choose the code and the severity |
| REVIEW-1203-04 | `REVIEW-1203-04 records no usage when the runtime reports none` | records no usage when the runtime reports none |
| REVIEW-1203-03 | `REVIEW-1203-03 starts no verifier call once the adapter call of another target failed` | starts no verifier call once the adapter call of another target failed |
| REVIEW-1206-02 | `REVIEW-1206-02 lists the skipped targets with their reasons and averages recorded usage over every record of the check` | lists the skipped targets with their reasons and averages recorded usage over every record of the check |
| REVIEW-1206-02 | `REVIEW-1206-02 names the relation the context followed to a changed spec, not one the context leaves out` | names the relation the context followed to a changed spec, not one the context leaves out |
| REVIEW-1207-01 | `REVIEW-1207-01 decides the verifier false positive again on the next judgment` | decides the verifier false positive again on the next judgment |
| REVIEW-1212-02 | `REVIEW-1212-02 hands review rebaseline and review ingest the options written after them` | hands review rebaseline and review ingest the options written after them |
| REVIEW-1200-01 | `REVIEW-1200-01 plans checks declared in config review\.checks and in a model\\` | plans checks declared in config review.checks and in a model\ |
| REVIEW-1200-02 | `REVIEW-1200-02 defaults a model check to one target per spec, and a select\(\) target may span several specs` | defaults a model check to one target per spec, and a select() target may span several specs |
| REVIEW-1200-02 | `REVIEW-1200-02 rejects a config check without select\(\) and a target naming an unknown spec` | rejects a config check without select() and a target naming an unknown spec |
| REVIEW-1200-03 | `REVIEW-1200-03 lets defineReviewOutput add only extra fields, and records them under extra` | lets defineReviewOutput add only extra fields, and records them under extra |
| REVIEW-1201-01 | `REVIEW-1201-01 accepts an async provider and hashes the files it reports` | accepts an async provider and hashes the files it reports |
| REVIEW-1201-02 | `REVIEW-1201-02 the relations provider follows the impact traversal with depth, relation types and an edge filter, in a stable order` | the relations provider follows the impact traversal with depth, relation types and an edge filter, in a stable order |
| REVIEW-1202-01 | `REVIEW-1202-01 RELIABILITY-017-01 the same specs and config give the same hash regardless of order, line endings, concurrency and where the checkout is` | the same specs and config give the same hash regardless of order, line endings, concurrency and where the checkout is |
| RELIABILITY-017-01 | `REVIEW-1202-01 RELIABILITY-017-01 the same specs and config give the same hash regardless of order, line endings, concurrency and where the checkout is` | the same specs and config give the same hash regardless of order, line endings, concurrency and where the checkout is |
| REVIEW-1202-02 | `REVIEW-1202-02 --show-packet prints the packet without calling the LLM` | --show-packet prints the packet without calling the LLM |
| REVIEW-1202-03 | `REVIEW-1202-03 records the judge signature apart from the packet hash, which does not depend on the model` | records the judge signature apart from the packet hash, which does not depend on the model |
| REVIEW-1203-01 | `REVIEW-1203-01 creates each adapter without tools and with an empty temporary working directory` | creates each adapter without tools and with an empty temporary working directory |
| REVIEW-1203-02 | `REVIEW-1203-02 corrects a malformed answer once, and reports a target whose answer stays malformed` | corrects a malformed answer once, and reports a target whose answer stays malformed |
| REVIEW-1203-03 | `REVIEW-1203-03 stops starting calls after an adapter error and keeps the records already written` | stops starting calls after an adapter error and keeps the records already written |
| REVIEW-1203-04 | `REVIEW-1203-04 stores the token usage the runtime reports` | stores the token usage the runtime reports |
| REVIEW-1204-01 | `REVIEW-1204-01 skips with exit 0 and touches no record when CI has no credentials` | skips with exit 0 and touches no record when CI has no credentials |
| REVIEW-1204-02 | `REVIEW-1204-02 --require-judge turns an unavailable judge into exit 14` | --require-judge turns an unavailable judge into exit 14 |
| REVIEW-1204-03 | `REVIEW-1204-03 refuses API-key billing with exit 13 when allowApiKey is false, unless --allow-api-key is given` | refuses API-key billing with exit 13 when allowApiKey is false, unless --allow-api-key is given |
| REVIEW-1205-01 | `REVIEW-1205-01 accepts the lint severities and rejects any other` | accepts the lint severities and rejects any other |
| REVIEW-1205-02 | `REVIEW-1205-02 treats an unknown spec ID or field path in subject or evidence as a schema mismatch` | treats an unknown spec ID or field path in subject or evidence as a schema mismatch |
| REVIEW-1205-03 | `REVIEW-1205-03 accepts a quote found in the context after collapsing whitespace, and rejects one that is not there` | accepts a quote found in the context after collapsing whitespace, and rejects one that is not there |
| REVIEW-1206-01 | `REVIEW-1206-01 skips an unchanged target without calling the LLM` | skips an unchanged target without calling the LLM |
| REVIEW-1206-02 | `REVIEW-1206-02 --dry-run gives the changed inputs with the relation path, and estimates tokens from recorded usage` | --dry-run gives the changed inputs with the relation path, and estimates tokens from recorded usage |
| REVIEW-1206-03 | `REVIEW-1206-03 --max-targets splits a run in a stable order without judging a target twice` | --max-targets splits a run in a stable order without judging a target twice |
| REVIEW-1207-01 | `REVIEW-1207-01 keeps a false positive with its text, status and the verifier rationale` | keeps a false positive with its text, status and the verifier rationale |
| REVIEW-1208-01 | `REVIEW-1208-01 writes records with a fixed key order and sorted lists` | writes records with a fixed key order and sorted lists |
| REVIEW-1208-02 | `REVIEW-1208-02 makes the fingerprint from check, target, code, subject or quote, and sorted evidence, never the message` | makes the fingerprint from check, target, code, subject or quote, and sorted evidence, never the message |
| REVIEW-1208-03 | `REVIEW-1208-03 a dismissed finding needs a statusNote` | a dismissed finding needs a statusNote |
| REVIEW-1208-04 | `REVIEW-1208-04 stores per-input hashes for the prompt, the schema, each spec and each file` | stores per-input hashes for the prompt, the schema, each spec and each file |
| REVIEW-1208-05 | `REVIEW-1208-05 carries a status over only for a one-to-one fingerprint match` | carries a status over only for a one-to-one fingerprint match |
| REVIEW-1208-05 | `REVIEW-1208-05 keeps a person\\` | keeps a person\ |
| REVIEW-1209-01 | `REVIEW-1209-01 RELIABILITY-016-01 evaluates missing, stale and open-finding records with no credential and no LLM` | evaluates missing, stale and open-finding records with no credential and no LLM |
| RELIABILITY-016-01 | `REVIEW-1209-01 RELIABILITY-016-01 evaluates missing, stale and open-finding records with no credential and no LLM` | evaluates missing, stale and open-finding records with no credential and no LLM |
| REVIEW-1209-02 | `REVIEW-1209-02 lets the gate severities be error, warning or off` | lets the gate severities be error, warning or off |
| REVIEW-1209-03 | `REVIEW-1209-03 warns on records whose check or target is gone, and review --prune removes them` | warns on records whose check or target is gone, and review --prune removes them |
| REVIEW-1209-04 | `REVIEW-1209-04 judgeChange ignore, warning and stale treat a record judged by another model in turn` | judgeChange ignore, warning and stale treat a record judged by another model in turn |
| REVIEW-1210-01 | `REVIEW-1210-01 records a result for the current packet and rejects one whose packet hash is no longer current` | records a result for the current packet and rejects one whose packet hash is no longer current |
| REVIEW-1212-01 | `REVIEW-1212-01 replaces the hashes, keeps the findings, and records the change without a personal identity` | replaces the hashes, keeps the findings, and records the change without a personal identity |
| REVIEW-1212-02 | `REVIEW-1212-02 needs --reason and leaves targets without a record alone` | needs --reason and leaves targets without a record alone |
| FR-036-01 | `REVIEW-1208 judgment record store` | - |
| FR-036-02 | `RELIABILITY-016, REVIEW-1209 review gate in lint` | - |

---

## TEST-083: Contract value check verification test (values outside what cli-contract.yaml declares are rejected before a command runs)

### Test Source

- **Path**: `test/cli/declared-values.test.ts`
- **Framework**: vitest

### Verified Requirements

- TESTABILITY-014

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TESTABILITY-014-02 | `TESTABILITY-014-02 .* rejects a value it does not declare with the input-error exit` | Every value the contract restricts is rejected outside its declaration |
| TESTABILITY-014-02 | `TESTABILITY-014-02 .* ends with (exit 1|the input-error exit 2)` | The CLI ends an undeclared value with the contract's input-error exit |
| COMMON-113-01 | `options the contract does not declare` | - |

---

## TEST-084: SSOT Contracts engine verification test (speckeeper ssot gives the output, exit code and written files of ssot-contracts; speckeeper/ssot is the library of the engine)

### Test Source

- **Path**: `test/ssot/ssot-cli.test.ts`
- **Framework**: vitest

### Verified Requirements

- SSOT-1300

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| SSOT-1300-01 | `SSOT-1300-01 speckeeper ssot (resolve|validate|generate|impact) gives what ssot-contracts` | Each ssot command gives the stdout, stderr, exit code and written files of the ssot-contracts command |
| SSOT-1300-02 | `SSOT-1300-02 each export is the one of ssot-contracts` | speckeeper/ssot exports the functions, sources and ResolveError of the engine |
| FR-038-01 | `speckeeper ssot resolve gives what ssot-contracts resolve gives` | - |
| FR-038-01 | `speckeeper ssot validate gives what ssot-contracts validate gives` | - |
| FR-038-01 | `speckeeper ssot generate gives what ssot-contracts generate gives` | - |
| FR-038-01 | `speckeeper ssot impact gives what ssot-contracts impact gives` | - |
| FR-038-02 | `speckeeper/ssot is the library of the engine` | - |

---

## TEST-085: Pass and fail verification test of the check and lint commands (coverage threshold, scan targets, schema validation of TypeScript specs, deep validation of OpenAPI matches)

### Test Source

- **Path**: `test/cli/verification.test.ts`
- **Framework**: vitest

### Verified Requirements

- COMMON-104
- LINT-400
- CHECK-602
- CHECK-604
- CHECK-1004
- CHECK-1005

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-104-02 | `COMMON-104-02 reports a violation as an error` | lint validates TypeScript specs against the model schema |
| LINT-404-01 | `LINT-400-01 lint says so on stderr` | lint notes registered models without any spec |
| CHECK-602-01 | `CHECK-602-01 check still scans the sources` | check scans the sources without any spec |
| CHECK-607-02 | `CHECK-604-01 fails a threshold of 100` | The coverage threshold is compared with the unrounded rate |
| CHECK-1004-02 | `CHECK-1004-02 warns when the path has another method only` | Method mismatch of a match without an operation |
| CHECK-1005-01 | `CHECK-1005-01 does nothing for a mapping with no method` | A mapping that opts into no check evaluates nothing |
| CHECK-1005-02 | `CHECK-1005-02 validates the operation the mapping names` | Response property check of a match without an operation |
| CHECK-608-01 | `specs that share a lookup key` | - |

---

## TEST-086: Check and impact with requirements written as SSOT Instances

### Test Source

- **Path**: `test/cli/check-ssot.test.ts`
- **Framework**: vitest

### Verified Requirements

- CHECK-602

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRACE-22-01 | `ties the requirements to the annotations of five languages and to a JUnit report` | - |
| IMPACT-705-01 | `impact lists the requirements that depend on the target and where annotations name them` | - |
| FR-002-01 | `impact lists the requirements that depend on the target and where annotations name them` | - |

---

## TEST-087: Contracts of requirements and terms that the package ships

### Test Source

- **Path**: `test/ssot/standard-contracts.test.ts`
- **Framework**: vitest

### Verified Requirements

- SSOT-1300

---

## TEST-088: The shipped types of the requirements, the design items, the decisions and the explanations

### Test Source

- **Path**: `test/ssot/standard-contracts.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRACE-28
- TYPE-10
- TYPE-1
- TYPE-2
- TYPE-3
- TYPE-4
- TYPE-5
- TYPE-6
- TYPE-7
- TYPE-8
- TYPE-9
- TYPE-12
- COVER-12
- COVER-15

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRACE-28-02 | `the findings of a reader of two requirements` | - |
| TYPE-10-02 | `a design item that excludes a requirement` | - |
| TYPE-1-01 | `the basis and the confirmation of a requirement` | - |
| TYPE-2-01 | `a design item derived from a requirement without satisfiesTargets` | - |
| TYPE-3-01 | `a design item that satisfies a term` | - |
| TYPE-4-01 | `a design item that depends on itself` | - |
| TYPE-5-01 | `negative control: a relation to a level that its type does not allow` | - |
| TYPE-6-01 | `passes a project that has nothing but the shipped Contracts` | - |
| TYPE-6-02 | `a relation field with no value may be left out` | - |
| TYPE-7-01 | `a note whose target is not in the` | - |
| TYPE-8-01 | `an explanation describes every kind of item that it may name` | - |
| TYPE-9-01 | `a design item without appliesTo` | - |
| TYPE-12-01 | `a use case and a term need only their meaningful fields` | - |
| COVER-12-02 | `passes the evidence of an acceptance criterion: paths and IDs` | - |
| COVER-15-03 | `passes an acceptance criterion of several methods, all of them or one, each with the evidence of its own` | - |
| FR-003-01 | `a note whose target is not in the` | - |
| FR-003-01 | `a design item that satisfies an ID that no Instance has` | - |
| FR-029-01 | `a requirement whose basis holds no decision` | - |
| FR-029-03 | `fails for a design item in the file of the requirements` | - |

---

## TEST-089: check: the fragments of the sources and the IDs they name

### Test Source

- **Path**: `test/core/ssot-fragments-check.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRACE-27
- TRACE-1
- TRACE-2
- TRACE-4
- TRACE-5
- TRACE-6
- TRACE-8
- TRACE-9
- TRACE-10
- TRACE-11
- TRACE-12
- TRACE-13
- TRACE-14
- TRACE-15
- TRACE-16
- TRACE-21
- TRACE-23

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRACE-27-01 | `a Contract as the implementation of what it promises` | - |
| TRACE-1-01 | `passes, and counts the fragments by language and by trace and the requirements by state` | - |
| TRACE-2-01 | `IDs that two items hold` | - |
| TRACE-4-01 | `fails for an annotation in a JSDoc comment` | - |
| TRACE-5-01 | `fails once for an unknown ID` | - |
| TRACE-6-01 | `fails for @verifies of` | - |
| TRACE-8-01 | `fails for a declaration without @implements` | - |
| TRACE-9-01 | `fails for a test without @verifies` | - |
| TRACE-9-02 | `a shell test file without test functions is one test` | - |
| TRACE-10-01 | `fails the fragments that reach no requirement with requireRequirementTrace` | - |
| TRACE-10-02 | `fails them by default, and only counts them with a reason` | - |
| TRACE-11-01 | `outside every glob, and passes over others` | - |
| TRACE-11-02 | `passes over the Contract files and the schema files` | - |
| TRACE-23-01 | `the files that nothing tells to be source code` | - |
| TRACE-12-01 | `fails for files on a file of a fragment language` | - |
| TRACE-13-01 | `fails for a generated file without the mark` | - |
| TRACE-14-01 | `names an ID that no Instance has` | - |
| TRACE-15-01 | `passes, and counts the fragments by language and by trace` | - |
| TRACE-15-02 | `counts apart the fragments whose requirements are all unconfirmed` | - |
| TRACE-16-01 | `counts no requirement in a state when each is confirmed, decided and satisfied` | - |
| TRACE-21-01 | `fails for a file that globs of two roles select` | - |
| FR-001-01 | `passes for @verifies of a design item, a decision, a requirement and acceptance criteria of both` | - |
| FR-001-01 | `fails for @verifies of %s, an item of %s` | - |
| FR-001-02 | `fails for an ID of two Instances of different Contracts` | - |
| FR-007-01 | `passes for @implements of a requirement, and counts the fragment as reaching it` | - |
| FR-008-01 | `fails once for an unknown ID` | - |
| FR-011-01 | `fails the fragments that reach no requirement with requireRequirementTrace` | - |
| FR-011-02 | `counts a design item derived from a record or the implementation that satisfies a requirement as reaching a requirement` | - |
| FR-012-01 | `passes for @implements of a requirement, and counts the fragment as reaching it` | - |
| FR-017-01 | `fails for a test without @verifies` | - |

---

## TEST-090: The languages of the files, the IDs of the fragments and the mark of a generated file

### Test Source

- **Path**: `test/core/fragments/index.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRACE-3
- TRACE-13
- FRAG-1
- COVER-7
- FRAG-3

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRACE-3-01 | `the IDs of the fragments` | - |
| TRACE-13-02 | `the mark of a generated file` | - |
| FRAG-1-01 | `the language of a file` | - |
| COVER-7-01 | `the language of @verifies` | - |
| FRAG-3-02 | `the calls of shared tests in a TypeScript test file` | - |

---

## TEST-091: The lists of the annotations, the settings ssot and the requirements through the design items

### Test Source

- **Path**: `test/core/ssot-annotations-settings.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRACE-3
- TRACE-5
- TRACE-7
- TRACE-10
- TRACE-22
- COVER-9
- CONFIG-1

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRACE-3-02 | `the list of an annotation` | - |
| TRACE-5-02 | `fails for an unknown ID after a space` | - |
| TRACE-7-01 | `fails for a word that is no ID` | - |
| TRACE-10-03 | `takes requireRequirementTrace as true, or as not enforced with a reason` | - |
| TRACE-22-02 | `without fragments, by the annotations of the sources` | - |
| COVER-9-01 | `the requirements implemented and tested through the design items` | - |
| CONFIG-1-01 | `the form of the settings ssot` | - |
| FR-059-01 | `the form of the settings ssot` | - |

---

## TEST-092: check: the coverage by language and the ties of the test results

### Test Source

- **Path**: `test/core/ssot-coverage.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRACE-17
- COVER-1
- COVER-2
- COVER-3
- COVER-4
- COVER-5
- COVER-6
- COVER-7
- COVER-8

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRACE-17-01 | `fails for a name that ties to two fragments of the file of the result` | - |
| COVER-1-01 | `fails a decision without an implementation` | - |
| COVER-2-01 | `fails a requirement that no design item satisfies` | - |
| COVER-3-01 | `the acceptance criteria by language and the language of a test` | - |
| COVER-4-01 | `fails a test that was only skipped` | - |
| COVER-5-01 | `the ties of the test results to the test fragments` | - |
| COVER-6-01 | `targets, generated files and languageNames` | - |
| COVER-7-01 | `fails a mark whose parentheses name no language` | - |
| COVER-8-01 | `fails a kind whose binding is there and selects no Instance` | - |
| FR-009-01 | `fails a requirement that no design item satisfies` | - |
| FR-009-02 | `gives the number and the ratio of all requirements that have code, and that have a test` | - |
| FR-009-03 | `negative control: fails the requirement in the language of its fragment without a test there` | - |
| NFR-002-01 | `fails for a name that ties to two fragments of the file of the result` | - |

---

## TEST-093: check: values, documents and use cases of the SSOT

### Test Source

- **Path**: `test/core/ssot-values-docs.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DOCS-14
- VALUE-1
- VALUE-2
- DOCS-3
- DOCS-4
- DOCS-5
- TRACE-20

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| DOCS-14-01 | `the text of a ssot_text block beside the one of the SSOT` | - |
| FR-005-03 | `the text of a ssot_text block beside the one of the SSOT` | - |
| VALUE-1-01 | `fails for two values of one subject and property that differ where they overlap` | - |
| VALUE-2-01 | `fails for the name of an error that no fragment naming the item holds` | - |
| DOCS-3-01 | `fails for a line outside the marker blocks` | - |
| DOCS-4-01 | `takes the documents of a pattern of ! out of the check` | - |
| DOCS-5-01 | `fails for an unknown comment style of embedoc` | - |
| TRACE-20-01 | `fails for a requirement that names no use case in satisfiesTargets` | - |
| FR-005-05 | `takes the documents of a pattern of ! out of the check` | - |
| FR-060-01 | `fails for a requirement that names no use case in satisfiesTargets` | - |

---

## TEST-094: The text outside the embedoc marker blocks

### Test Source

- **Path**: `test/core/docs-check.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DOCS-5

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| DOCS-5-01 | `the text outside the marker blocks` | - |

---

## TEST-095: The embed ssot_text of embedoc

### Test Source

- **Path**: `test/embedoc/ssot-text.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DOCS-1
- DOCS-2

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| DOCS-1-01 | `ssot_text writes a text field of an Instance` | - |
| DOCS-2-01 | `ssot_text fails the build of embedoc` | - |
| FR-005-02 | `embedoc build writes the changed text of an item into the document that names it` | - |

---

## TEST-096: review: the context ssot-trace

### Test Source

- **Path**: `test/review/ssot-trace-context.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- REVIEW-1214
- REVIEW-1215

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| REVIEW-1214-01 | `holds the item, its fragment and its test` | - |
| REVIEW-1215-01 | `takes the record as stale after a change of the text of the fragment of the item` | - |
| FR-016-02 | `names the block of code or test that changed and the requirement that its item satisfies` | - |

---

## TEST-097: The reading shared by the scanners of the fragments

### Test Source

- **Path**: `test/core/fragments/common.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FRAG-2

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FRAG-2-01 | `the leading comments of every reader with attributes` | - |

---

## TEST-098: The fragments of TypeScript and JavaScript

### Test Source

- **Path**: `test/core/fragments/ts.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FRAG-3

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FRAG-3-01 | `returns the outermost describe, it and test calls as tests` | - |
| FRAG-3-03 | `tells how the titles of the results of a test differ from its name` | - |

---

## TEST-099: The fragments of Go

### Test Source

- **Path**: `test/core/fragments/go.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FRAG-4

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FRAG-4-01 | `returns the functions that go test runs as tests` | - |

---

## TEST-100: The fragments of Rust

### Test Source

- **Path**: `test/core/fragments/rust.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FRAG-5

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FRAG-5-01 | `returns each outermost item as a declaration, with its whole extent` | - |

---

## TEST-101: The fragments of shell

### Test Source

- **Path**: `test/core/fragments/shell.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FRAG-6

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FRAG-6-01 | `returns each outermost function definition, in every form, as a declaration` | - |

---

## TEST-102: The fragments of Python

### Test Source

- **Path**: `test/core/fragments/python.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FRAG-7

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FRAG-7-01 | `returns each outermost def, async def and class once` | - |

---

## TEST-103: The fragments of PHP

### Test Source

- **Path**: `test/core/fragments/php.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FRAG-8

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FRAG-8-01 | `returns each outermost function, class, interface, trait, enum and const once` | - |

---

## TEST-104: The fragments of Swift

### Test Source

- **Path**: `test/core/fragments/swift.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FRAG-9

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FRAG-9-01 | `returns each outermost declaration once and nothing for imports` | - |

---

## TEST-105: The fragments of C

### Test Source

- **Path**: `test/core/fragments/c.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FRAG-10

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FRAG-10-01 | `returns each outermost declaration named by what it declares` | - |

---

## TEST-106: The 0.22.0 checks added after the first record: the helpers of the tests, @implements of a requirement, the acceptance criteria apart, the implementation marks of md, the closed schemas and the fields of the config

### Test Source

- **Path**: `test/core/ssot-fragments-check.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRACE-18
- TRACE-19
- TRACE-9

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FRAG-3-04 | `a file with syntax that the installed TypeScript cannot read` | - |
| TRACE-18-01 | `the helpers of a test file belong to the IDs that its tests verify` | - |
| TRACE-19-01 | `passes for @implements of a requirement, and counts the fragment as reaching it` | - |
| TRACE-18-02 | `the files of testSupport that the globs of tests select too` | - |
| TRACE-9-03 | `a test file of any language without a test unit is one test, by the annotation at its head` | - |

---

## TEST-107: The acceptance criteria apart from the items

### Test Source

- **Path**: `test/core/ssot-coverage.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- COVER-10
- COVER-11
- COVER-12
- COVER-13
- COVER-5
- COVER-9

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COVER-9-02 | `the results of each requirement, by the tests that they tie to` | - |
| COVER-10-01 | `the acceptance criteria, a check apart from the items` | - |
| COVER-5-02 | `a call of tests that another file holds, with @verifies` | - |
| COVER-5-03 | `the results of a test of .each` | - |
| COVER-13-01 | `the ratios of the requirements` | - |
| COVER-5-06 | `a test with a failed or skipped result fails the check, once` | - |
| COVER-5-07 | `a failed or skipped result that ties to no test` | - |
| COVER-5-05 | `results that would pass, or fail, a test that they are not of` | - |
| COVER-5-04 | `a test file without a test unit, one test by the annotation at its head` | - |
| COVER-11-01 | `does not ask for a test of a design item whose only acceptance criterion is verified by` | - |
| COVER-12-01 | `counts apart the items verified by a test, otherwise with a record, and not yet` | - |
| FR-029-02 | `lists every design item and every requirement by its ID, each on the lines of its own kind` | - |

---

## TEST-108: The implementation marks of md

### Test Source

- **Path**: `test/core/ssot-values-docs.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DOCS-8

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| DOCS-8-01 | `does not count an implementation mark` | - |

---

## TEST-109: A field that the Contract of an item does not declare

### Test Source

- **Path**: `test/ssot/standard-contracts.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TYPE-11

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TYPE-11-01 | `a field that the Contract of an item does not declare` | - |

---

## TEST-110: The mistakes in the config: fields that are not known, and values of another form

### Test Source

- **Path**: `test/utils/config-fields.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- CONFIG-1

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CONFIG-1-01 | `each kind of mistake in the settings of the checks` | - |
| FR-059-01 | `fails every command that reads it, with the field, its place and what to write` | - |
| FR-059-02 | `fails every command that reads it, with the field, its place and what to write` | - |

---

## TEST-111: The annotation source of the global scan

### Test Source

- **Path**: `test/unit/annotation-checker.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- CHECK-606

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CHECK-606-01 | `detects annotations in different comment styles` | - |
| FR-031-01 | `runGlobalScan with annotation source` | - |

---

## TEST-112: The flowchart that scaffold reads

### Test Source

- **Path**: `test/scaffold/mermaid-parser.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- COMMON-108

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-108-01 | `assigns labels from later occurrences when first has none` | - |

---

## TEST-113: The form of the spec data that scaffold writes

### Test Source

- **Path**: `test/scaffold/yaml-format.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- COMMON-111

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMMON-111-01 | `generates YAML spec files and loadYamlDir index` | - |

---

## TEST-114: The bundle of the CLI in a folder without the optional packages

### Test Source

- **Path**: `test/bundle/isolation.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DEPLOYABILITY-011
- LLM-1211

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| DEPLOYABILITY-011-01 | `starts without @aaac/runtime installed` | - |
| LLM-1211-02 | `LLM-1211-02 an LLM command exits 11` | - |

---

## TEST-115: The design of speckeeper checked by ssot-contracts

### Test Source

- **Path**: `test/ssot/ssot-contracts.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- SSOT-1301
- DOCS-12

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| SSOT-1301-01 | `the design of this repository passes` | - |
| DOCS-12-01 | `the templates of the documents hold no rule` | - |

---

## TEST-116: The records of the violations and the generated files of the design of speckeeper

### Test Source

- **Path**: `test/ssot/ssot-baseline.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- SSOT-1301

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| SSOT-1301-02 | `baseline of the self-check` | - |

---

## TEST-117: The examples of the README

### Test Source

- **Path**: `test/docs/readme.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DOCS-7
- DOCS-15

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FR-005-01 | `passes the check of the fragments, the documents, the values and the coverage` | - |
| DOCS-7-01 | `the examples of the SSOT of the README` | - |
| DOCS-15-01 | `the texts of the repository` | - |
| NFR-013-01 | `the texts of the repository` | - |

---

## TEST-118: The embed test_example

### Test Source

- **Path**: `test/embedoc/test-example.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DOCS-7

---

## TEST-119: The records of the review as the fingerprints of the requirements, their code and their tests

### Test Source

- **Path**: `test/review/fingerprints.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- REVIEW-1215
- REVIEW-1212
- SCOPE-003
- SCOPE-004

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FR-014-01 | `fails after a change of %s of a requirement, until the record is updated` | - |
| FR-014-02 | `passes while nothing changed: the fingerprints are the same each time` | - |
| FR-015-01 | `fails after a change of %s of a requirement, until the record is updated` | - |
| FR-016-03 | `fails after a change of %s of a requirement, until the record is updated` | - |
| FR-017-02 | `fails after a change of %s of a requirement, until the record is updated` | - |
| CR-002-01 | `leaves the files of the requirements, the code and the external sources as they are` | - |
| CR-002-02 | `names the side that changed, after a change of %s only` | - |
| SCOPE-003-01 | `leaves the files of the requirements, the code and the external sources as they are` | - |
| SCOPE-004-01 | `leaves the files of the requirements, the code and the external sources as they are` | - |
| SCOPE-004-02 | `leaves the files of the requirements, the code and the external sources as they are` | - |
| SCOPE-004-03 | `leaves the files of the requirements, the code and the external sources as they are` | - |

---

## TEST-120: The npm package, and the checks and the templates generated from the contracts

### Test Source

- **Path**: `test/design/package.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DEPLOYABILITY-010
- CHECK-1018
- BUILD-303
- SSOT-1301
- TESTABILITY-014

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| NFR-003-01 | `runs its bin, and loads every entry of exports` | - |

---

## TEST-121: The update of the lockfiles for npm audit

### Test Source

- **Path**: `test/design/audit-remediation.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DEPLOYABILITY-013

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| NFR-005-02 | `the update of the lockfiles for npm audit` | - |

---

## TEST-122: The expansion of a path pattern

### Test Source

- **Path**: `test/utils/glob.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- PORTABILITY-004

---

## TEST-123: The shared vocabulary of the package entry

### Test Source

- **Path**: `test/core/vocabulary.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- COMPATIBILITY-010

---

## TEST-124: The embed that writes a generated file into a document

### Test Source

- **Path**: `test/embedoc/file-embeds.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DOCS-9

---

## TEST-125: The embeds of the API and of the commands

### Test Source

- **Path**: `test/docs/embeds.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DOCS-6
- DOCS-11

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| DOCS-6-01 | `the API of a module from its types and comments` | - |
| DOCS-11-01 | `the commands from their specifications` | - |

---

## TEST-126: The names that the entries of the package keep, and the results of the relation functions

### Test Source

- **Path**: `test/core/public-names.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- COMPATIBILITY-010

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COMPATIBILITY-010-01 | `COMPATIBILITY-010-01: the names that 0.21.1 exported` | - |
| COMPATIBILITY-010-02 | `COMPATIBILITY-010-02: validateRelationLevel and RELATION_CONSTRAINTS` | - |
| NFR-011-01 | `COMPATIBILITY-010-01: the names that 0.21.1 exported` | - |
| NFR-011-01 | `COMPATIBILITY-010-02: validateRelationLevel and RELATION_CONSTRAINTS` | - |

---

## TEST-127: The file and the line of a spec in the output of lint and check

### Test Source

- **Path**: `test/cli/spec-files.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRANSPARENCY-007

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRANSPARENCY-007-02 | `TRANSPARENCY-007-02 finds every spec of a large file without reading its lines again for each` | - |

---

## TEST-128: The examples of the input specification of scaffold

### Test Source

- **Path**: `test/docs/scaffold-spec.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- DOCS-7

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FR-034-01 | `gives the files, the levels and the checker bindings that the document tells` | - |

---

## TEST-129: The fingerprints of the fragments

### Test Source

- **Path**: `test/core/fragments/fingerprint.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FINGERPRINT-1
- FINGERPRINT-2
- FINGERPRINT-4

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FINGERPRINT-1-01 | `is the same after a change of %s only` | - |
| FINGERPRINT-1-02 | `is another after a change of any one token, taken at random` | - |
| FINGERPRINT-1-03 | `takes as the same code` | - |
| FINGERPRINT-2-01 | `leaves out its methods, which have their own` | - |
| FINGERPRINT-4-01 | `is that of its whole text, with the comments and the white space, but for the line endings` | - |

---

## TEST-130: The fingerprints of what an item of the SSOT promises

### Test Source

- **Path**: `test/core/ssot-fingerprints.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FINGERPRINT-5

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FINGERPRINT-5-01 | `is the same after a change of the writing only` | - |

---

## TEST-131: The hash of a value and the one text of it

### Test Source

- **Path**: `test/utils/canonical.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FINGERPRINT-3

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FINGERPRINT-3-01 | `gives one text for a value, whatever the order of its keys` | - |

---

## TEST-132: check: each kind of failure of ssot by its code, each with a sample of its fault

### Test Source

- **Path**: `test/core/ssot-issues.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRACE-24

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRACE-24-01 | `writes the code before the message, after the ID that the failure is of` | - |
| TRACE-24-02 | `%s: fails for %s` | - |
| TRACE-24-03 | `has a sample for each code` | - |

---

## TEST-133: check: the commit and the artifact that the test results are of

### Test Source

- **Path**: `test/core/ssot-result-target.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- COVER-14

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COVER-14-01 | `counts those of another commit as no result, and says both commits` | - |
| COVER-14-02 | `counts the results of the artifact that is there, whatever the commit and the working tree are` | - |
| COVER-14-03 | `fails by the entry, and lists no failure of the old results` | - |

---

## TEST-134: check: the same result as JSON

### Test Source

- **Path**: `test/cli/check-json.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- CHECK-609

### Implemented Command

- CMD-CHECK

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CHECK-609-01 | `says what the text says, in the form of the contract` | - |
| CHECK-609-02 | `gives the verdict of each requirement, with its languages and its criteria` | - |
| CHECK-609-03 | `gives the commit and the number of the files that changed after it` | - |
| CHECK-609-04 | `gives the places of an issue as fields` | - |

---

## TEST-135: impact: from a place in the code and from the name of a test

### Test Source

- **Path**: `test/cli/impact-code.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- IMPACT-706

### Implemented Command

- CMD-IMPACT

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| IMPACT-706-01 | `follows the relations from the items of the block` | - |
| IMPACT-706-02 | `lists the requirements of the tests of the name` | - |
| IMPACT-706-03 | `says why a target is not found` | - |
| FR-018-02 | `FR-018-02 lists the requirements of the block at` | - |

---

## TEST-136: check: the records and the methods of the acceptance criteria

### Test Source

- **Path**: `test/core/ssot-verification-ways.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- COVER-15

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| COVER-15-01 | `the records that coverage.evidence asks for` | - |
| COVER-15-02 | `a criterion of several methods` | - |

---

## TEST-137: check: the fields of a requirement (derived, acceptsInput, basis)

### Test Source

- **Path**: `test/core/ssot-requirement-fields.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRACE-16
- TRACE-20
- TRACE-25

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRACE-16-02 | `counts apart the requirements without a basis and those whose basis is none, each with its ID` | - |
| TRACE-20-02 | `derived, with requireUsecase` | - |
| TRACE-25-01 | `acceptsInput` | - |

---

## TEST-138: check: the items that exclude each other

### Test Source

- **Path**: `test/core/ssot-exclusions.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TYPE-10

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TYPE-10-01 | `fails two items of %s where their languages and their databases meet` | - |

---

## TEST-139: check: the values that the code of an item holds

### Test Source

- **Path**: `test/core/ssot-code-values.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- VALUE-3

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| VALUE-3-01 | `fails after a change of the SSOT alone, and after one of the code of one language alone` | - |
| VALUE-3-02 | `finds %j as a literal of its value` | - |

---

## TEST-140: check: the pairs of requirements without a relation

### Test Source

- **Path**: `test/core/relation-candidates.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRACE-26

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRACE-26-01 | `counts the pairs of code of two requirements once, with the first places and the number of the others, and none of tests and of wider code` | - |

---

## TEST-141: The imports that a fragment uses

### Test Source

- **Path**: `test/core/fragments/imports.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FINGERPRINT-6

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FINGERPRINT-6-01 | `are those whose names it holds, and the rest is counted` | - |
| FINGERPRINT-6-02 | `are none that is not seen in a file whose code is all in fragments` | - |

---

## TEST-142: What check says of the verification of the requirements: what is a change of one, its premises, the results of its tests and the settings

### Test Source

- **Path**: `test/review/verification-check.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FINGERPRINT-10
- FINGERPRINT-11
- EVIDENCE-1
- EVIDENCE-3
- CONFORM-1
- CONFORM-2
- CONFORM-4

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FINGERPRINT-10-01 | `is told by the promises, the blocks, the tests with their helpers, and the heads of the files` | - |
| FINGERPRINT-11-02 | `is one at the end of %s` | - |
| EVIDENCE-1-03 | `reads and writes the evidence in a folder outside the project` | - |
| EVIDENCE-3-03 | `count for the requirement whose state is the same, of a test of an item that two requirements share` | - |
| CONFORM-1-01 | `fails for the requirement alone after a change of %s, and names what changed` | - |
| CONFORM-2-01 | `gives the judgment of each requirement in the JSON in the form of the contract` | - |
| CONFORM-2-02 | `fails the requirement of the strict level alone, of two that lack the same` | - |
| CONFORM-4-02 | `asks for the tests and a judgment of the impact after a change of a file of testData` | - |
| FR-012-02 | `fails for the requirement alone after a change of %s, and names what changed` | - |
| FR-016-01 | `fails for the requirement alone after a change of %s, and names what changed` | - |
| FR-054-01 | `fails the requirement of the strict level alone, of two that lack the same` | - |
| FR-054-03 | `fails the requirement of the strict level alone, of two that lack the same` | - |

---

## TEST-143: check: the contradictions that a reader found between two requirements

### Test Source

- **Path**: `test/core/ssot-contradictions.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- TRACE-28

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| TRACE-28-01 | `fails until the resolution is recorded, wherever the finding is written` | - |
| FR-003-02 | `fails until the resolution is recorded, wherever the finding is written` | - |

---

## TEST-144: The packets of the verification, their answers, and the reason of a change of a requirement

### Test Source

- **Path**: `test/review/evidence-packets.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- EVIDENCE-2
- CONFORM-1
- CONFORM-2
- CONFORM-4
- REVIEW-1216

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| EVIDENCE-2-03 | `are there for each evidence that a requirement lacks` | - |
| EVIDENCE-2-04 | `refuses an answer when %s changed after its packet` | - |
| EVIDENCE-2-05 | `takes its ID with the setting only` | - |
| EVIDENCE-2-07 | `may have one answer for the requirements of its packet` | - |
| CONFORM-1-03 | `takes no basis that is only code of the project` | - |
| CONFORM-2-03 | `ask for the signatures that they name when %s` | - |
| CONFORM-4-03 | `is shown in one packet for the requirements with the same change` | - |
| REVIEW-1216-01 | `is told from a change of the code and of the design, and settles neither` | - |
| CR-002-02 | `is told from a change of the code and of the design, and settles neither` | - |
| FR-022-02 | `ask for the signatures that they name when %s` | - |

---

## TEST-145: The JSON of a command when the code of the project writes to stdout

### Test Source

- **Path**: `test/utils/stdout.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- LINT-403
- IMPACT-705

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| LINT-403-02 | `is the document alone in %s` | - |
| IMPACT-705-02 | `is the document alone in %s` | - |

---

## TEST-146: The roles, those that one must not hold together, and the checked signatures of the evidence

### Test Source

- **Path**: `test/review/roles.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- ROLE-2
- ROLE-3
- ROLE-4

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| ROLE-2-01 | `takes the roles of the example` | - |
| ROLE-2-02 | `negative control: refuses %s` | - |
| ROLE-3-01 | `fails for one key that signed as two roles to be held apart` | - |
| ROLE-3-02 | `fails for a requirement without the signature of a role, and names the roles` | - |
| ROLE-3-03 | `says how many pairs the keys tell, and which they do not` | - |
| ROLE-4-01 | `fails for the signatures that are only written in the evidence` | - |

---

## TEST-147: What a requirement lacks under a policy: the state, the evidence and the signatures, without a project

### Test Source

- **Path**: `test/review/conformance.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- CONFORM-1
- CONFORM-3
- CONFORM-4
- EVIDENCE-2

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CONFORM-1-02 | `is asked for at the level %s after an approved statement was changed, whoever approves the new one` | - |
| CONFORM-3-01 | `stops the way over a state between with the result %s, until an approval answers it` | - |
| CONFORM-4-01 | `takes a judgment from the approved state to the one of now, and none of two in a row` | - |
| EVIDENCE-2-01 | `counts no audit of either of two who made it one after the other` | - |
| EVIDENCE-2-06 | `is none at the level recorded, and one at signed when the audit that holds it counts` | - |
| FR-050-04 | `asks for the tests of the state of now beside the audit, and says both` | - |
| FR-050-06 | `judges the same evidence by another policy, and changes none of it` | - |

---

## TEST-148: The files of the evidence, the text of a signature and the values of a state

### Test Source

- **Path**: `test/review/evidence.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- EVIDENCE-1
- FINGERPRINT-11

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| EVIDENCE-1-01 | `is a problem after a change of one letter, under another name, and in the folder of another requirement` | - |
| EVIDENCE-1-02 | `of the kind %s changes with every field but the signature, and with the role` | - |
| FINGERPRINT-11-01 | `are of the subject alone, for the tests, and for an audit` | - |

---

## TEST-149: The evidence and the state in the commands check, review --emit and review ingest

### Test Source

- **Path**: `test/review/conformance-check.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- EVIDENCE-2
- EVIDENCE-3
- CONFORM-2
- CONFORM-5

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| CONFORM-5-01 | `leads from the changed block to the requirement, by each block between` | - |
| EVIDENCE-2-02 | `an evidence of who made it names those before it that no other one names` | - |
| EVIDENCE-3-01 | `count in another commit for a requirement whose state is the same` | - |
| EVIDENCE-3-02 | `are not taken when one of them failed, whatever the audit says` | - |
| FR-050-05 | `is changed and removed by no command` | - |
| FR-054-02 | `fail the requirement that names one that is not there, and no other` | - |

---

## TEST-150: The code that a requirement rests on, in TypeScript and JavaScript

### Test Source

- **Path**: `test/review/premises-ts.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FINGERPRINT-7
- FINGERPRINT-8

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FINGERPRINT-7-01 | `changes with %s` | - |
| FINGERPRINT-8-01 | `3. the state changes with a block of the range that is named nowhere` | - |
| FINGERPRINT-8-02 | `fails when a package that is imported is not installed` | - |

---

## TEST-151: What is reached in a graph of what the code uses

### Test Source

- **Path**: `test/core/premises/graph.test.ts`
- **Framework**: vitest
- **Result JSON**: `test-results/all.json`

### Verified Requirements

- FINGERPRINT-7

### Test Case Patterns

| Acceptance Criteria ID | Pattern | Description |
|------------------------|---------|-------------|
| FINGERPRINT-7-02 | `is reached as far as it is by joining what is used until nothing is added` | - |

---
