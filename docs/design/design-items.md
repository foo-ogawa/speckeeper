# Design Items

## Functional

| ID | Title | Area |
|----|-------|------|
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
| TYPE-1 | The type of a requirement requires a basis of the person who decided it, and the state of its confirmation | TYPE |
| TYPE-2 | A design item has a type of its own, and requires its origin and the links that its origin asks for | TYPE |
| TYPE-3 | The relations of design items and decisions have a fixed target type | TYPE |
| TYPE-4 | A cycle in the dependencies of design items and decisions fails | TYPE |
| TYPE-5 | The relations between elements follow the levels and the direction that their type allows | TYPE |
| TYPE-6 | The relations between requirements are held and read in a field for each type | TYPE |
| TYPE-7 | A disagreement between the two forms of the relations fails | TYPE |
| TYPE-8 | An explanation describes only items of the kinds that it may describe | TYPE |
| TYPE-9 | Design items and decisions require the languages that realize them | TYPE |
| TRACE-1 | check reads the Instances of the SSOT with their IDs from ssot of the speckeeper config | TRACE |
| TRACE-2 | An ID that two items hold fails | TRACE |
| TRACE-3 | @implements and @verifies in the line comments right before a fragment are read as a list of IDs | TRACE |
| TRACE-4 | An annotation in a comment of a form that is not read fails | TRACE |
| TRACE-5 | An annotation that names an ID that the SSOT does not have fails | TRACE |
| TRACE-6 | A @verifies that names an item of a kind that a test may not name fails | TRACE |
| TRACE-7 | A word that cannot be read as an ID in the list of an annotation fails | TRACE |
| TRACE-8 | An implementation fragment without @implements fails | TRACE |
| TRACE-9 | A test fragment without @verifies fails | TRACE |
| TRACE-10 | An implementation fragment, a test or a generated file that reaches no requirement fails, and is only counted when the check is relaxed with a reason | TRACE |
| TRACE-11 | A file that git tracks and that is in no glob of a role fails | TRACE |
| TRACE-12 | A file without declarations is tied by the @implements of its head comments | TRACE |
| TRACE-13 | A file that is left out of the check of the fragments as a generated one is checked to be generated | TRACE |
| TRACE-14 | The IDs in items of the lines of the roles are those of Instances of the SSOT | TRACE |
| TRACE-15 | The implementation fragments are listed by what they reach, one by one, with their file and line | TRACE |
| TRACE-16 | The requirements are counted by their state of confirmation, basis and design | TRACE |
| TRACE-17 | The result of the checks of the SSOT is given by the exit code | TRACE |
| FRAG-1 | The language of a file is told by its extension and its `#!` line | FRAG |
| FRAG-2 | A source is split into fragments of declarations, methods, statements and tests, with the comments right before each | FRAG |
| FRAG-3 | The fragments of TypeScript and JavaScript are read by the compiler API of TypeScript | FRAG |
| FRAG-4 | The fragments of Go are read | FRAG |
| FRAG-5 | The fragments of Rust are read | FRAG |
| FRAG-6 | The fragments of shell are read | FRAG |
| FRAG-7 | The fragments of Python are read | FRAG |
| FRAG-8 | The fragments of PHP are read | FRAG |
| FRAG-9 | The fragments of Swift are read | FRAG |
| FRAG-10 | The fragments of C are read | FRAG |
| FINGERPRINT-1 | The fingerprint of a fragment is the hash of its tokens without the comments and the white space | FINGERPRINT |
| FINGERPRINT-2 | A fragment inside another one is not in the fingerprint of the outer one | FINGERPRINT |
| FINGERPRINT-3 | The canonical JSON and the hash are computed in one place, which the records of review and the fingerprints both use | FINGERPRINT |
| FINGERPRINT-4 | The fingerprint of a file that is not read into fragments is the hash of its whole text | FINGERPRINT |
| FINGERPRINT-5 | Requirements, design items and decisions have a fingerprint for each unit of their commitments | FINGERPRINT |
| FINGERPRINT-6 | The imports that a fragment uses are tied to it by their names | FINGERPRINT |
| FINGERPRINT-7 | What a fragment uses is told by the reader of its language, and followed in one place for all languages | FINGERPRINT |
| FINGERPRINT-8 | What is not decided widens the range, and has its place and its reason | FINGERPRINT |
| FINGERPRINT-10 | The way in which the content is read has a number for each language, which is a part of the state of a requirement | FINGERPRINT |
| FINGERPRINT-11 | The state of a requirement holds what it is made of and what it rests on, and has one value for the tests and one for an audit | FINGERPRINT |
| EVIDENCE-1 | An evidence of the verification is one file that is written once and never changed | EVIDENCE |
| EVIDENCE-2 | There are three kinds of evidence, made from the answers to what --emit of review writes | EVIDENCE |
| EVIDENCE-3 | The results of the tests count for the state in which they were taken, requirement by requirement | EVIDENCE |
| CONFORM-1 | Whether a requirement conforms is judged each time from its state, its evidence and the results of its tests | CONFORM |
| CONFORM-2 | The settings decide which signature an audit needs and what each kind of change asks for, for each level of strictness | CONFORM |
| CONFORM-3 | Of results that contradict each other, the bad one holds until an approval answers it | CONFORM |
| CONFORM-4 | A change of the premises alone asks for a judgment of its impact from the approved state | CONFORM |
| CONFORM-5 | A failure names the code that changed and the way to the requirement, and the summary counts how wide the premises are | CONFORM |
| COVER-1 | A design item and a decision have an implementation fragment and a test in each language that they apply to | COVER |
| COVER-2 | A requirement has an implementation and a test in each language, through the design items that satisfy it | COVER |
| COVER-3 | An acceptance criterion verified by test has a test | COVER |
| COVER-4 | In the mode results, only a test whose results all passed counts | COVER |
| COVER-5 | The results of the tests tie to the test fragments | COVER |
| COVER-6 | The fragments of a glob that generates the code of other languages, and the generated files, count for the languages of their targets | COVER |
| COVER-7 | The languages in the parentheses of @verifies of a test tell the languages that it counts for | COVER |
| COVER-8 | The numbers of the coverage are given by language, as the number met, the number of all and the unmet IDs | COVER |
| COVER-11 | An item whose acceptance criteria are all verified otherwise than by a test is asked for no test | COVER |
| COVER-12 | The records of a verification otherwise than by a test are checked, and the numbers of each way are given without adding them up | COVER |
| COVER-13 | The number and the ratio of the requirements that have code and of those that have a test are given | COVER |
| COVER-14 | The test results of another commit, and results of which it is not known what they are of, are taken as no result | COVER |
| COVER-15 | A setting makes the record of an acceptance criterion verified otherwise than by a test required, and a criterion may have several methods | COVER |
| COVER-9 | The implementations and the tests of a requirement are counted through the design items that satisfy it | COVER |
| VALUE-1 | Two items with different values of one property of one subject in ranges that overlap fail | VALUE |
| VALUE-2 | The name of an error that a design item has is asked for in the fragments that implement it | VALUE |
| DOCS-1 | The text of an item of the SSOT is embedded in a document by the embedoc renderer ssot_text | DOCS |
| DOCS-2 | A ssot_text marker that does not match the SSOT makes the build of embedoc fail | DOCS |
| DOCS-3 | Text outside the embedoc markers fails | DOCS |
| DOCS-4 | Documents that machines read and generated documents are left out of the check of the text outside the markers | DOCS |
| DOCS-5 | The embedding markers are read by the same rules as in embedoc | DOCS |
| REVIEW-1214 | The review context ssot-trace gives the item, and the text of the fragments and the tests tied to it | REVIEW |
| REVIEW-1215 | A record of a review with ssot-trace is stale when the text of the item, a fragment or a test changes | REVIEW |
| REVIEW-1216 | A change of the requirement and a change of the code are settled apart | REVIEW |
| TYPE-10 | Items declared to exclude each other that are in force at the same time fail | TYPE |
| VALUE-3 | A contradiction between the code and the SSOT includes a value or an error name of an item that the code does not agree with | VALUE |
| ROLE-1 | The means to assign roles to agents has the form of the request and the form of handing over the result for each role | ROLE |
| ROLE-2 | Roles, and the pairs of roles that one must not hold together, are Instances of the standard type speckeeper.role | ROLE |
| ROLE-3 | check compares the fingerprints of the keys of the checked signatures with the declared roles | ROLE |
| ROLE-4 | The judgment and the check of the roles take checked signatures only | ROLE |
| DOCS-6 | The reference of the API is generated from the types and the comments, and embedded | DOCS |
| DOCS-7 | The code in the documents is embedded from regions of the test files and the source | DOCS |
| TRACE-18 | The helpers of a test file are tied to the IDs that the tests of the same file verify | TRACE |
| TRACE-19 | @implements of an implementation fragment may name design items, decisions and requirements | TRACE |
| TYPE-11 | A field that a type does not declare fails | TYPE |
| COVER-10 | A setting chooses whether the coverage of the acceptance criteria fails or is only counted | COVER |
| DOCS-8 | An implementation mark in a document is read as the ID that the document implements | DOCS |
| CONFIG-1 | An unknown field in the config, and a value of another form in the settings of the checks, fail | CONFIG |
| CHECK-606 | A source annotation reads spec IDs from the annotations in comments | CHECK |
| CHECK-607 | check --coverage passes or fails by the coverage that follows the relations and by the threshold | CHECK |
| CHECK-608 | lookupKeys of a model changes the name that is looked for in each type of source | CHECK |
| CHECK-609 | check gives the same judgment as in text in JSON too | CHECK |
| COMMON-108 | scaffold reads the Mermaid flowcharts of Markdown | COMMON |
| COMMON-109 | scaffold turns the label of an edge into a relation type, and warns for an edge that does not fit | COMMON |
| COMMON-110 | scaffold takes the level of a model from the title of its subgraph | COMMON |
| COMMON-111 | scaffold writes the data files of the specs in the form of --format | COMMON |
| COMMON-112 | new makes one file of an element with the ID of the next number | COMMON |
| COMMON-113 | A combination of arguments that does not match the contract fails before the command runs | COMMON |
| CONFIG-2 | A relative path in the config is read from the folder of the config file | CONFIG |
| CONFIG-3 | A config file that is there and cannot be read fails | CONFIG |
| IMPACT-704 | insights gives the relations of the specs in the JSON of ExternalInsight | IMPACT |
| IMPACT-705 | impact gives the relations of the requirements of the SSOT, and the places of the code and the tests tied to them | IMPACT |
| IMPACT-706 | impact gives the requirements tied to a place in the code and to the name of a test too | IMPACT |
| LINT-403 | lint gives its results in the forms text, json and github | LINT |
| LINT-404 | It is reported when the registered models have no spec at all | LINT |
| LLM-1105 | The LLM commands end with exit code 2 for an error of the config or the input | LLM |
| LLM-1106 | An LLM command whose whole input is in the prompt gives no tools | LLM |
| SSOT-1301 | The design of speckeeper itself is checked by ssot-contracts | SSOT |
| TRACE-20 | A setting asks each requirement to name a use case | TRACE |
| TRACE-21 | The globs of the roles give one role to each file, and a glob that selects nothing fails | TRACE |
| TRACE-22 | In a config without fragments, the requirements are compared with the annotation sources and the test results | TRACE |
| TRACE-23 | The files that are not known to be source code are counted by kind in the summary | TRACE |
| TRACE-24 | Each kind of failure of the checks of the SSOT has a fixed code, and a sample of each code is always found | TRACE |
| TRACE-25 | A requirement that takes input is asked for an acceptance criterion of input that is not normal | TRACE |
| TRACE-26 | The pairs of requirements that have something in common and no decided relation are counted by clue | TRACE |
| TRACE-28 | What was read as a contradiction between the texts of two requirements is recorded, and fails until its resolution is recorded | TRACE |
| TRACE-27 | The files of Contracts and schemas count as an implementation of a design item only when they are named by their path | TRACE |
| TYPE-12 | Only the fields that carry the meaning of a requirement, a use case and a term are required | TYPE |
| LINT-405 | A spec written in TypeScript is checked by the schema of its model | LINT |
| CONFIG-4 | The TypeScript of the user is read without a build before it | CONFIG |
| LLM-1107 | agents writes the resolved definitions of the agents | LLM |
| BUILD-303 | The checks and the templates that the product runs are generated from the contracts in advance | BUILD |
| BUILD-304 | Only files whose content changed are written, and those created, updated and unchanged are counted | BUILD |
| DOCS-14 | A document whose embedded text of the SSOT is not the current text of the SSOT fails | DOCS |
| DOCS-9 | The generated sections of the SSOT are embedded in the documents by embedoc | DOCS |
| DOCS-11 | The tables of the commands are generated from the specs of the commands and embedded in the documents | DOCS |
| DOCS-12 | The operations of the contract decide the order and the groups of the items of the documents, and the templates only put the text together | DOCS |
| DOCS-15 | Keep the texts of the repository in English, with links to public repositories only | DOCS |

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
| COMPATIBILITY-010 | Published names stay until the changelog announces a change | COMPATIBILITY |
| DEPLOYABILITY-010 | npm Distribution | DEPLOYABILITY |
| TESTABILITY-011 | CLI Test Infrastructure | TESTABILITY |
| TESTABILITY-012 | CLI Command Test Coverage | TESTABILITY |
| TESTABILITY-013 | Test-Specification Traceability | TESTABILITY |
| TESTABILITY-014 | CLI Definition-Implementation Consistency | TESTABILITY |
| TESTABILITY-015 | CLI Backward Compatibility | TESTABILITY |
| RELIABILITY-016 | Lint Without Network or LLM Credentials | RELIABILITY |
| RELIABILITY-017 | Deterministic Review Packets | RELIABILITY |
| DEPLOYABILITY-011 | The bundle of the bin runs in a folder without the optional dependencies too | DEPLOYABILITY |
| DEPLOYABILITY-012 | The version number comes only from version of package.json | DEPLOYABILITY |
| DEPLOYABILITY-013 | An update of dependencies for a vulnerability is checked to bring in no new vulnerability | DEPLOYABILITY |
| PORTABILITY-004 | The patterns of paths are expanded into files by one set of rules | PORTABILITY |
| TESTABILITY-018 | The sources are checked by the rules of eslint | TESTABILITY |

## Constraints

| ID | Title | Area |
|----|-------|------|
| TECHNICAL-001 | Minimize External Dependencies | TECHNICAL |
| USABILITY-002 | Zero-config Startup | USABILITY |
| SCOPE-003 | No Implementation Code Generation | SCOPE |
| SCOPE-004 | Respect External SSOT | SCOPE |
| SCOPE-005 | Traceability and verification at the level of DO-178C and LOBSTER claim no conformance to a standard | SCOPE |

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

Can define references to external SSOT (OpenAPI, DDL, IaC, etc.). A reference names its target, and the built-in scanners read OpenAPI and DDL only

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

Generate the JSON of the exporters of the models under specs/ (for example, a JSON Schema of each entity), and the reference graph of all the specifications in specs/index.json

### Rationale

For use as contract definitions with external systems, validation, and input for lint/check/impact analysis

### Acceptance Criteria

- **BUILD-302-01**: What an exporter of a model with the target specs writes is placed under specs/ (for example, specs/schemas/entities/<ID>.json) [test]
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

To verify model-specific constraints (required attributes, etc.)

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

Verify consistency between TS models (external SSOT references) and external SSOT (OpenAPI, DDL, and any format that a project adds a scanner for)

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

speckeeper check validates the specs against OpenAPI and DDL files through the global scan of the sources declared in speckeeper.config.ts (the openapi and ddl scanners) and the deepValidation of the models, which replaced the per-model checker factories

### Acceptance Criteria

- **CHECK-1000-01**: All child requirements (CHECK-1001~CHECK-1018) are satisfied [review]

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

**Derived from**: record | **Area**: CHECK

The source path of a spec is the path that the sourcePath of the externalChecker of its model returns. A model whose specs hold no path returns a fixed path of its own

### Acceptance Criteria

- **CHECK-1017-01**: When a spec holds a path, the sourcePath of its model returns that path [test]
- **CHECK-1017-02**: When the specs of a model hold no path, the sourcePath of the model returns one fixed path for all of them [test]

---

## CHECK-1018: Minimal New Dependencies

**Derived from**: record | **Area**: CHECK

node-sql-parser is the only external package added for the checkers, and it is included in the shipped files

### Acceptance Criteria

- **CHECK-1018-01**: node-sql-parser is the only package added for the checkers. It is in devDependencies and not in dependencies [review]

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
- **EXTENSIBILITY-006-03**: The lint rules (lintRules) and the checks of the matched content (deepValidation) are defined in the models under _models/. A custom scanner is defined in sources of speckeeper.config.ts [review]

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

## COMPATIBILITY-010: Published names stay until the changelog announces a change

**Derived from**: record | **Area**: COMPATIBILITY

The names of the values and the types that the entries of the package (`speckeeper`, `speckeeper/dsl`, `speckeeper/insight-provider` and `speckeeper/ssot`) export stay exported with the same arguments, return values and types until the changelog announces a change. A name that the product itself no longer uses stays too. A function that judges the same thing as lint calls the check of lint and does not implement the judgment again.

### Acceptance Criteria

- **COMPATIBILITY-010-01**: All names of the values and the types that the entries of the published version 0.21.1 export are exported from the same entries. [test]
- **COMPATIBILITY-010-02**: The functions that judge the levels of relations, their cycles and the references of the registry, and the table of the constraints of each relation type, return the same values as in the published version 0.21.1. [test]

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

TestRef definitions in ssot/instances/test-ref.yaml provide bidirectional traceability between tests and specifications

### Rationale

To ensure all acceptance criteria are covered by test cases and maintain spec-test traceability

### Acceptance Criteria

- **TESTABILITY-013-01**: TestRef definitions (TEST-020~025) exist in ssot/instances/test-ref.yaml for each CLI test file [test]
- **TESTABILITY-013-02**: TestRefs are linked to corresponding command IDs via implementsCommand [test]
- **TESTABILITY-013-03**: speckeeper check succeeds for all TestRefs [test]
- **TESTABILITY-013-04**: speckeeper check --coverage achieves 100% for target acceptance criteria [test]

---

## TESTABILITY-014: CLI Definition-Implementation Consistency

**Derived from**: record | **Area**: TESTABILITY

CLI command definitions in ssot/instances/cli-command.yaml match cli-contract.yaml and generated code in src/generated/

### Rationale

To ensure specification, DSL contract, and generated implementation stay synchronized

### Acceptance Criteria

- **TESTABILITY-014-01**: All command definitions in ssot/instances/cli-command.yaml match cli-contract.yaml and generated code (parameters, subcommands, exit codes) [test]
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

Limit the runtime dependencies (dependencies of package.json) to stable libraries like Zod. ssot-contracts is a package of the same maintainers and is used while it is 0.x

### Acceptance Criteria

- **TECHNICAL-001-01**: Keep dependency package count under 20 [inspection]
- **TECHNICAL-001-02**: Every package of dependencies except ssot-contracts has a stable major version (1.0 or later) [review]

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

- **SCOPE-003-01**: speckeeper does not generate or modify code under src/ [test]
- **SCOPE-003-02**: API contracts (TypeScript types, routes, clients) generated by external tools from OpenAPI [review]
- **SCOPE-003-03**: DB connections (Entity types, repositories) generated by ORM/DDL tools from DDL/schema [review]

---

## SCOPE-004: Respect External SSOT

**Derived from**: record | **Area**: SCOPE

Treat API specs, DB definitions, IaC definitions as external SSOT, speckeeper only references them, and verifies API specs and DB definitions

### Acceptance Criteria

- **SCOPE-004-01**: Do not directly generate or modify OpenAPI files [test]
- **SCOPE-004-02**: Do not directly generate or modify DDL/Prisma schemas [test]
- **SCOPE-004-03**: Do not directly generate or modify CloudFormation/Terraform [test]
- **SCOPE-004-04**: Principle is to fix speckeeper side when consistency check fails [review]

---

## TYPE-1: The type of a requirement requires a basis of the person who decided it, and the state of its confirmation

**Derived from**: requirement | **Area**: TYPE

The types of the requirements (functional requirement, nonfunctional requirement and constraint) have the required fields basis (the list of what the requirement is based on) and confirmation (unconfirmed or confirmed). ssot-contracts validate fails by the invariant basisHasDecision for a requirement whose basis has no entry of the kind decision (the record of the person who decided it).

### Acceptance Criteria

- **TYPE-1-01**: In "the basis and the confirmation of a requirement" of test/ssot/standard-contracts.test.ts, a requirement with a basis without an entry decision, with an empty basis and with a basis of entries record only fails by basisHasDecision, a requirement without basis or without confirmation and one with a confirmation that is not listed fail by the schema, and an unconfirmed requirement with an entry decision passes. [test]

---

## TYPE-2: A design item has a type of its own, and requires its origin and the links that its origin asks for

**Derived from**: requirement | **Area**: TYPE

A design item (speckeeper.design-item) has another type than a requirement, with the required fields derivedFrom (requirement, record, standard or implementation), statement and appliesTo. A design item with derivedFrom requirement has one or more requirements in satisfiesTargets (the invariant satisfiesWhenFromRequirement), one with record has an entry of the kind record or decision in basis, and one with standard has an entry of the kind standard (the invariant basisWhenFromRecordOrStandard).

### Acceptance Criteria

- **TYPE-2-01**: In "the shipped types of the trace" of test/ssot/standard-contracts.test.ts, a project with a design item of each origin passes, a design item without derivedFrom and one with a derivedFrom that is not listed fail by the schema, a design item from a requirement without satisfiesTargets (or with an empty one) fails by satisfiesWhenFromRequirement, and a design item from a record or a standard without the matching basis fails by basisWhenFromRecordOrStandard. [test]

---

## TYPE-3: The relations of design items and decisions have a fixed target type

**Derived from**: requirement | **Area**: TYPE

satisfiesTargets of a design item takes only Instances of the requirement types (those that extend speckeeper.requirement), and refinesTargets of a decision (speckeeper.decision) takes exactly one design item. ssot-contracts validate fails for a relation to an Instance of another type, to an ID that does not exist, or to two or more.

### Acceptance Criteria

- **TYPE-3-01**: In "the shipped types of the trace" of test/ssot/standard-contracts.test.ts, a design item that satisfies a term, a use case or an ID that does not exist, and a decision that refines a requirement, a decision or an explanation fail by the relation, and a decision that refines two design items fails by the schema. [test]

---

## TYPE-4: A cycle in the dependencies of design items and decisions fails

**Derived from**: requirement | **Area**: TYPE

ssot-contracts validate fails by the invariant dependsOnNoCycle for a design item, a decision or an explanation whose dependsOnTargets leads back to itself through any number of steps (a reference to itself included), and by the relation for a dependency on an ID that does not exist.

### Acceptance Criteria

- **TYPE-4-01**: In "the shipped types of the trace" of test/ssot/standard-contracts.test.ts, a design item that depends on itself and two design items that depend on each other fail by dependsOnNoCycle, and a decision that depends on an ID that does not exist fails by the relation. [test]

---

## TYPE-5: The relations between elements follow the levels and the direction that their type allows

**Derived from**: requirement | **Area**: TYPE

ssot-contracts validate fails by the invariant relationLevel for a relation between elements (requirements, use cases, terms and the other types that extend speckeeper.element, in <type>Targets) that does not follow the target levels and the direction that its type allows, and for one to the element itself.

### Acceptance Criteria

- **TYPE-5-01**: In "the shipped Contracts stand alone" of test/ssot/standard-contracts.test.ts, a requirement that names a term of a level that the type does not allow in includes, and one that names itself in uses, fail by relationLevel. [test]

---

## TYPE-6: The relations between requirements are held and read in a field for each type

**Derived from**: requirement | **Area**: TYPE

An element (a requirement included) has its relations to other elements in the <type>Targets of each type (implements, satisfies, refines, verifies, verifiedBy, dependsOn, uses, includes, traces and relatedTo). relationNotes (notes with a type, a target and a description) is an optional field, only for the relations that need a description. A relation field without a value may be left out, and validate, check and impact read the same relations whether it is left out or an empty list.

### Acceptance Criteria

- **TYPE-6-01**: In "the shipped Contracts stand alone" of test/ssot/standard-contracts.test.ts, a project with a relation satisfies from the requirement FR-001 to the requirement FR-002 passes. [test]
- **TYPE-6-02**: In "a relation field with no value may be left out" of test/ssot/standard-contracts.test.ts, the result of validate, the IDs and the requirements of check, and the relation graph of impact are the same for a project that leaves the relation fields without a value out and for one that has them as empty lists, and a relation that is written (uses to an ID that does not exist) fails when the others are left out too. [test]

---

## TYPE-7: A disagreement between the two forms of the relations fails

**Derived from**: requirement | **Area**: TYPE

ssot-contracts validate fails by the invariant relationNotesAgree for an entry of relationNotes of an element that names a target that is not in the <type>Targets of its type, or that has an unknown type. A relation without a note is no error.

### Acceptance Criteria

- **TYPE-7-01**: In "negative control: a note whose target is not in the <type>Targets of its type, and a note of an unknown type" of test/ssot/standard-contracts.test.ts, a note with a target that is not in Targets and a note of an unknown type fail by relationNotesAgree, and in "passes a relation written in <type>Targets only, without a note" a relation without a note passes. [test]

---

## TYPE-8: An explanation describes only items of the kinds that it may describe

**Derived from**: requirement | **Area**: TYPE

An explanation (speckeeper.explanation) has text and describesTargets, and describes requirements, design items, decisions, external items, use cases and terms. ssot-contracts validate fails for one that describes an explanation or an ID that does not exist (the invariant describesKnownTargets), and for one without a target (the schema).

### Acceptance Criteria

- **TYPE-8-01**: In "the shipped types of the trace" and "an explanation describes every kind of item that it may name" of test/ssot/standard-contracts.test.ts, explanations that describe requirements, design items, decisions, external items, use cases and terms pass, one that describes an explanation and one that describes an ID that does not exist fail by describesKnownTargets, and one without a target fails by the schema. [test]

---

## TYPE-9: Design items and decisions require the languages that realize them

**Derived from**: requirement | **Area**: TYPE

A design item and a decision have the required field appliesTo.languages (a list of one or more of the languages, file and doc that realize the commitment). ssot-contracts validate fails for an item without appliesTo, for an empty list and for a language that is not listed. The coverage by language (COVER-1) counts against this list.

### Acceptance Criteria

- **TYPE-9-01**: In "the shipped types of the trace" of test/ssot/standard-contracts.test.ts, a design item without appliesTo, one with an empty appliesTo.languages, one with a language that is not listed and a decision without appliesTo fail by the schema, and design items that file, doc and [ts, file] realize pass. [test]

---

## TRACE-1: check reads the Instances of the SSOT with their IDs from ssot of the speckeeper config

**Derived from**: requirement | **Area**: TRACE

When the speckeeper config (speckeeper.config.yaml, TS or JS) has the field ssot, speckeeper check reads the Instances of the bindings of ssot.config.yaml, and uses each Instance with its ID, its type and its relation fields. It runs with speckeeper.config.yaml and ssot.config.yaml only (no definition of a model).

### Acceptance Criteria

- **TRACE-1-01**: In "the well-formed project (only speckeeper.config.yaml)" of test/core/ssot-fragments-check.test.ts, check of a project with only speckeeper.config.yaml and ssot.config.yaml ends without a failure, and the summary has the states of the requirements of the SSOT (the IDs of FR-002 and FR-003). [test]

---

## TRACE-2: An ID that two items hold fails

**Derived from**: requirement | **Area**: TRACE

When the field ssot is there, check fails when two Instances (also of different types) have the same ID, and when the ID of an Instance is that of an acceptance criterion, and reports the ID, and the types and the files that hold it.

### Acceptance Criteria

- **TRACE-2-01**: In "6. IDs that two items hold" of test/core/ssot-fragments-check.test.ts, the same ID on two Instances of different types, and an Instance with the ID of an acceptance criterion, fail with the ID, the types and the files. [test]

---

## TRACE-3: @implements and @verifies in the line comments right before a fragment are read as a list of IDs

**Derived from**: requirement | **Area**: TRACE

`@implements <ID>…` and `@verifies <ID>…` in the line comments (`//` or `#`) right before a fragment of a source are read as a list of IDs separated by white space or commas, and tie the fragment to the items of the SSOT. The list ends at the next annotation or at the period that ends a sentence. An annotation of a doc comment (such as `@implements {Type}` of JSDoc) is not read as an annotation.

### Acceptance Criteria

- **TRACE-3-01**: In "the IDs of the fragments" of test/core/fragments/index.test.ts, the IDs of the line comments right before a fragment are read, and those of doc comments and block comments are returned apart. [test]
- **TRACE-3-02**: In "the list of an annotation" of test/core/ssot-annotations-settings.test.ts, all IDs separated by white space are read, the list ends at the next annotation and at the period that ends a sentence, and an annotation of a doc comment is not read as an annotation. [test]

---

## TRACE-4: An annotation in a comment of a form that is not read fails

**Derived from**: requirement | **Area**: TRACE

`@implements` and `@verifies` in a doc comment (JSDoc, `///`, a docstring or PHPDoc) or in a block comment are not read as IDs. check fails with the file and the line, and asks to write them in a line comment.

### Acceptance Criteria

- **TRACE-4-01**: In "fails for an annotation in a JSDoc comment, which is not read as the ID" of test/core/ssot-fragments-check.test.ts, an annotation in a JSDoc comment fails with the file and the line. [test]

---

## TRACE-5: An annotation that names an ID that the SSOT does not have fails

**Derived from**: requirement | **Area**: TRACE

When an annotation of a fragment, or one in the head comments of a file, names an ID that no Instance and no acceptance criterion of the SSOT has, check fails and reports the ID, the file and the line, once for each ID and place.

### Acceptance Criteria

- **TRACE-5-01**: In "2. IDs that the SSOT does not have, and IDs of a kind that the annotation may not name" of test/core/ssot-fragments-check.test.ts, an unknown ID fails once with the file and the line, and so does an unknown ID in the head comments of a file. [test]
- **TRACE-5-02**: In "the lists of the annotations" of test/core/ssot-annotations-settings.test.ts, an unknown ID after white space, and a word in the form of an ID after an ID, fail as unknown IDs. [test]

---

## TRACE-6: A @verifies that names an item of a kind that a test may not name fails

**Derived from**: requirement | **Area**: TRACE

`@verifies` of a test fragment may name design items, decisions and requirements, and the acceptance criteria of requirements and design items. When it names an Instance of another kind, such as an explanation or an external item, check fails with the ID, the kind, the file and the line.

### Acceptance Criteria

- **TRACE-6-01**: In "2. IDs that the SSOT does not have, and IDs of a kind that the annotation may not name" of test/core/ssot-fragments-check.test.ts, a @verifies that names a design item, a decision, a requirement or an acceptance criterion of either passes, and one that names an explanation or an external item fails with the kind. [test]

---

## TRACE-7: A word that cannot be read as an ID in the list of an annotation fails

**Derived from**: requirement | **Area**: TRACE

When the list of an annotation holds a word that cannot be read as an ID, check fails with the word, the file and the line (for the annotations of fragments and for those in the head comments of a file).

### Acceptance Criteria

- **TRACE-7-01**: In "fails for a word that is no ID, in a fragment and in the head of a whole file" of test/core/ssot-annotations-settings.test.ts, a word that is no ID in the annotation of a fragment and in that of the head of a file fails with the word, the file and the line. [test]

---

## TRACE-8: An implementation fragment without @implements fails

**Derived from**: requirement | **Area**: TRACE

check fails for each implementation fragment (declaration, method or statement) without `@implements` in a file of the sources globs of fragments of ssot, with its kind, its name, the file and the line, and counts it in the summary among the fragments that reach no design item.

### Acceptance Criteria

- **TRACE-8-01**: In "fails for a declaration without @implements, and lists it as reaching no design item" of test/core/ssot-fragments-check.test.ts, a declaration without @implements fails with the file and the line, and is in the list of reaching no design item. [test]

---

## TRACE-9: A test fragment without @verifies fails

**Derived from**: requirement | **Area**: TRACE

check fails for each test fragment (a test function, describe, it, test and the like) without `@verifies` in a file of the globs of tests of fragments and of testSupport of ssot, with the name of the test, the file and the line. A test file of any language without a single test unit is one test (its name is the path of the file) when the line comments before its first fragment have `@verifies`, and its declarations are helpers of that test, tied to the same IDs. A shell test file without `@verifies` fails as one test. In a file that has test units, a `@verifies` at the head that is not right before a test fails as misplaced, with the file and the line.

### Acceptance Criteria

- **TRACE-9-01**: In "fails for a test without @verifies" and "fails for a Go test without @verifies" of test/core/ssot-fragments-check.test.ts, a TS test and a Go test without @verifies fail with the file and the line. [test]
- **TRACE-9-02**: In "a shell test file without test functions is one test" of test/core/ssot-fragments-check.test.ts, a shell test file without test functions counts as one test by the @verifies at its head, and fails without @verifies. [test]
- **TRACE-9-03**: The tests "a test file of any language without a test unit is one test, by the annotation at its head" of test/core/ssot-fragments-check.test.ts pass (ts, go, python, php and rust). [test]

---

## TRACE-10: An implementation fragment, a test or a generated file that reaches no requirement fails, and is only counted when the check is relaxed with a reason

**Derived from**: requirement | **Area**: TRACE

When the design item that `@implements` of an implementation fragment names (or the decision, and the design item that it refines) satisfies no requirement, check fails with the name of the fragment, the file and the line, and derivedFrom of the design item. When the decision is tied to no design item that is there (it has no refinesTargets, or it names a design item that is not there), check fails with the name of the fragment and the IDs that it names. A file of files fails with the file and the items when neither the items of its line nor what `@implements` at its head names reaches a requirement (external items and explanations only included). In the same way a test fails when nothing that its `@verifies` names (for an acceptance criterion, the item that holds it) reaches a requirement, and the helpers of a file of testSupport and a file of generated fail when no item of their line does. Tests fail one by one, and testSupport and generated once for each file. vendored and testData are no code of the project. Nothing is asked of each of their files and fragments, and the line of the config fails once when none of its items reaches a requirement. An external item (speckeeper.external) has no relation to a requirement, so its line names the ID of a requirement or a design item too. It is the same when requireRequirementTrace of ssot is left out and when it is true. Only with `{ enforce: false, reason: <reason> }` are they counted and do not fail, and the first line of the summary of check then says each time that reaching a requirement is not enforced, with the number of what reaches none, that number by role, and the reason. A setting without a reason or with an empty one, and false alone, are errors of the config.

### Acceptance Criteria

- **TRACE-10-01**: In "fails the fragments that reach no requirement with requireRequirementTrace" and "fails a design item derived from a standard that satisfies no requirement with requireRequirementTrace, and counts it by its origin" of test/core/ssot-fragments-check.test.ts, a fragment that reaches a design item that satisfies no requirement fails. [test]
- **TRACE-10-02**: In "fails them by default, and only counts them with a reason, which the first line of the summary gives with their number", "passes by default a project whose fragments all reach a requirement", "fails by default a fragment whose decision belongs to no design item that is there, and only counts it with a reason", "fails by default a file of files whose line names only items that reach no requirement, and only counts it with a reason", "fails by default a test, the helpers of testSupport and a generated file that reach no requirement, and only counts them with a reason" and "fails by default each line of vendored and testData whose items reach no requirement, once for all its files, and only counts it with a reason" of test/core/ssot-fragments-check.test.ts, they fail without the setting, and are only counted when it is relaxed with a reason, and the first line of the summary has the reason and the number. [test]
- **TRACE-10-03**: In "takes requireRequirementTrace as true, or as not enforced with a reason" of test/core/ssot-annotations-settings.test.ts, false alone and a setting without a reason or with an empty one are errors. [test]

---

## TRACE-11: A file that git tracks and that is in no glob of a role fails

**Derived from**: requirement | **Area**: TRACE

When ssot has the field fragments, check fails, with the file, for each file that git tracks and that is source code (a file of a fragment language or of another language, told by its extension, its name, or, without an extension, its `#!` line or its permission to run; FRAG-1) or of a kind without declarations (YAML, plist, Dockerfile, Containerfile and the workflows of CI), and that is in no glob of fragments, files, generated, vendored, testSupport or testData. For a file of a language that is no fragment language, it says what told the language (the extension, the name of the file, the name of the interpreter or the permission to run) and to put the file in a role such as files or vendored. A document of the globs of docs (but no file of a fragment language or of a kind without declarations) does not fail, as the check of docs reads it. A file that is not known to be source code does not fail and is counted in the summary (TRACE-23). The files of the SSOT itself (the Instances, ssot.config.yaml, the speckeeper config, the Contracts and schemas, and the renderers of generate) are left out.

### Acceptance Criteria

- **TRACE-11-01**: In "fails for tracked files of a fragment language or without declarations outside every glob, and passes over others", "fails for a script outside every glob whose interpreter is of no fragment language, and says how to give it a role", "fails for code outside every glob whose extension or name is of a language that is not read, and passes over documents and values" and "takes a document of docs of any kind that is not read as code, and fails for the same kind outside docs" of test/core/ssot-fragments-check.test.ts, source code and files without declarations outside the globs fail, and other files do not. [test]
- **TRACE-11-02**: In "the files of the SSOT itself" of test/core/ssot-fragments-check.test.ts, the files of the Contracts and schemas in the folders of contracts and those of the renderers of generate are left out, and other files, and the file of an Instance that no binding selects, fail. [test]

---

## TRACE-12: A file without declarations is tied by the @implements of its head comments

**Derived from**: requirement | **Area**: TRACE

Each file of the globs of files of ssot (a file without declarations) is one fragment as a whole, tied to the IDs of items of its line and to those that `@implements` of its head comments (in a plist, after the XML declaration and the document type) names. check fails for a file of a fragment language in files.

### Acceptance Criteria

- **TRACE-12-01**: In "fails for files on a file of a fragment language, and ties a whole file without @implements at its head to the items of its line" and "reads the head comments of a plist after its XML declaration" of test/core/ssot-fragments-check.test.ts, a file of a fragment language fails, a file without @implements at its head is tied to the items of its line, and the head comments of a plist are read. [test]

---

## TRACE-13: A file that is left out of the check of the fragments as a generated one is checked to be generated

**Derived from**: requirement | **Area**: TRACE

A file of the globs of generated of ssot is tied to the IDs of items of its line and left out of the check of the fragments. This holds only for a file that has `generated` and `do not edit` on one of its first 10 lines (upper or lower case), an output of generate of ssot.config.yaml, or a file that the registry of ssot-contracts compile-behaviors lists with its sha256. check fails for a file that is none of these and for one whose content is not that of the sha256 of the registry.

### Acceptance Criteria

- **TRACE-13-01**: In "fails for a generated file without the mark that is no output of ssot-contracts", "takes an output of generate of ssot.config.yaml as generated" and "takes a file that the registry of compile-behaviors lists with its sha256, and fails when the sha256 differs" of test/core/ssot-fragments-check.test.ts, a file that has no mark and is no output, and one whose sha256 differs, fail, and the outputs of generate and the files of the registry are taken as generated. [test]
- **TRACE-13-02**: In "the mark of a generated file" of test/core/fragments/index.test.ts, only a file that has generated and do not edit on one of its first 10 lines is judged to have the mark of a generated file. [test]

---

## TRACE-14: The IDs in items of the lines of the roles are those of Instances of the SSOT

**Derived from**: requirement | **Area**: TRACE

Each line of files, generated, vendored, testSupport and testData of ssot has the form `{ files, items }`, with one or more IDs in items. check fails, with the role, the number of the line and the ID, for a line without items or with an empty one, and for one that has an ID in items that no Instance has.

### Acceptance Criteria

- **TRACE-14-01**: In "fails for a line of %s without items, and for one whose items are empty" and "fails for a line of %s that names an ID that no Instance has" of test/core/ssot-fragments-check.test.ts, such lines of the five roles fail. [test]

---

## TRACE-15: The implementation fragments are listed by what they reach, one by one, with their file and line

**Derived from**: requirement | **Area**: TRACE

The summary of check counts the implementation fragments in three groups, those that reach a requirement (those that reach only unconfirmed requirements are counted apart), those that reach a design item that satisfies no requirement (by derivedFrom of the design item) and those that reach no design item, and lists the fragments of each group one by one as `<file>:<line> <name>`. Two fragments of one file are listed apart.

### Acceptance Criteria

- **TRACE-15-01**: In "passes, and counts the fragments by language and by trace and the requirements by state" of test/core/ssot-fragments-check.test.ts, the three fragments of src/a.ts (add, LIMIT and MODE) are on lines of their own in the groups of what they reach. [test]
- **TRACE-15-02**: In "3. counts" of test/core/ssot-fragments-check.test.ts, a fragment that reaches a design item from a record or the implementation that satisfies a requirement counts as reaching a requirement, one that reaches only unconfirmed requirements counts in a number of its own, and one that reaches a design item from a requirement that satisfies none counts as reaching no requirement. [test]

---

## TRACE-16: The requirements are counted by their state of confirmation, basis and design

**Derived from**: requirement | **Area**: TRACE

The summary of check counts the requirements that are unconfirmed, those without a basis of the kind decision, those that a design item satisfies and those that no design item satisfies, and gives the IDs of the unconfirmed ones, of those without such a basis and of those without a design item. On another line, it counts the requirements without the field basis (an empty one included) and those whose basis has only the kind none in two numbers with their IDs (of the first, no basis is written, and for the second it was searched and not found).

### Acceptance Criteria

- **TRACE-16-01**: In "passes, and counts the fragments by language and by trace and the requirements by state" and "counts no requirement in a state when each is confirmed, decided and satisfied" of test/core/ssot-fragments-check.test.ts, the line Requirement states has the number and the IDs of each state. [test]
- **TRACE-16-02**: In "counts apart the requirements without a basis and those whose basis is none, each with its ID" of test/core/ssot-requirement-fields.test.ts, the line Requirement bases has the two numbers and their IDs apart. [test]

---

## TRACE-17: The result of the checks of the SSOT is given by the exit code

**Derived from**: requirement | **Area**: TRACE

The exit code is 1 when the checks of the SSOT in check (the inventory of the fragments, the coverage, the values and the documents) have one or more errors, and stays 0 when they have none. The checks ask for no interactive input.

### Acceptance Criteria

- **TRACE-17-01**: In test/core/ssot-coverage.test.ts, the exit code of check is 1 for a project where the name of a result ties to two fragments, and is not set (0) for a well-formed project, in both modes markers and results. [test]

---

## FRAG-1: The language of a file is told by its extension and its `#!` line

**Derived from**: requirement | **Area**: FRAG

The language of a source file (ts, go, rust, shell, python, php, swift or c) is told by its extension. Only for a file without an extension, it is told by the interpreter of the `#!` line on its first line (the form `/usr/bin/env -S` included, without the version number at the end of the name, `python3.12` or `node20`). Source code of a language that is no fragment language (other languages, scripts, components of a page, definitions of data, templates, styles and rules of a build) is told by a fixed list of extensions (such as .rb, .java, .ps1, .vue, .sql, .tf, .hbs, .tpl, .css and .html), names of files (such as Makefile) and interpreters (such as ruby, perl and ksh), and, for a file without an extension and without a `#!` line, by its permission to run (the mode of git). It is not read into fragments and is counted by the file. Files of documents and values (such as .md, .json, .toml and .csv) are not taken as source code. The `#!` line of a file with an extension is not read, as a template (such as .sh.hbs) or a document may begin with the `#!` line of the file that it writes or of an example. An attribute of Rust (`#![…]`) is not taken as a `#!` line.

### Acceptance Criteria

- **FRAG-1-01**: The tests "the scanners of the languages" and "the language of a file" of test/core/fragments/index.test.ts pass. [test]

---

## FRAG-2: A source is split into fragments of declarations, methods, statements and tests, with the comments right before each

**Derived from**: requirement | **Area**: FRAG

A source file is split into the outermost declarations (declaration), the methods of a type (method), the runs of outermost statements that run when the file is loaded (statement, separated by a blank line or a comment) and the test units (test), and each fragment has its first line, its last line and its name. import, re-export and the declaration of the package are no fragments. The comments right before a fragment (a blank line ends them, and attributes and decorators may stand between) are the comments of that fragment. In a test file, the test units are test, and the other fragments are returned too (the helpers of the tests; TRACE-18).

### Acceptance Criteria

- **FRAG-2-01**: The tests of test/core/fragments/common.test.ts pass (how the comments right before a fragment are collected, and how a comment between an attribute and a declaration and a comment at the end of a line are taken, is the same in all languages). [test]

---

## FRAG-3: The fragments of TypeScript and JavaScript are read by the compiler API of TypeScript

**Derived from**: requirement | **Area**: FRAG

A file of ts (.ts, .tsx, .mts, .cts, .js, .jsx, .mjs or .cjs) is read by the compiler API of TypeScript, and its outermost statements and the members of its classes are fragments. An import that only loads a module counts as a statement. In a test file, an outermost call of describe, it or test (with chains such as .each, .skip and .only) is a test, named by the string of its first argument. Without typescript, and with an installed typescript without the API that the reading needs (such as version 7; the API tells it, and not the number of the version), it is an error that gives the version that was found and says that version 5 or 6 is needed. For a file with syntax that the installed typescript cannot read, no fragment is counted, and the first such syntax fails with the version, the file and the line (in a JavaScript file and in a script without an extension, syntax of TypeScript only, and what TypeScript refuses without a misreading of the ends of the fragments [octal numbers, `\033`, `089`, a decorator of an argument and the like], is read and does not fail). In a test file, an outermost call that is no describe, it or test is a test too when the line comments right before it have `@verifies` (a function of another file holds the tests). Its name is its first argument when that is a string, and else the name of the function that is called (`<call>` for a function without a name). A call without `@verifies` stays a helper of the tests. A test with `.each` or `.for` holds, besides its name, the texts of its title around the values that are put in (formats such as `%s`, and `$name`, `$a.b` and `$#`). A test whose first argument is no string (a variable, or a template with values) has a mark that its title is not known.

### Acceptance Criteria

- **FRAG-3-01**: The tests of test/core/fragments/ts.test.ts pass. [test]
- **FRAG-3-02**: The test "the calls of shared tests in a TypeScript test file" of test/core/fragments/index.test.ts passes (a call without `@verifies`, an annotation before a blank line, an annotation in a doc comment, a statement that is no call, and a file that is no test file make no test). [test]
- **FRAG-3-03**: The tests of test/core/fragments/ts.test.ts whose names begin with "tells how the titles of the results of a test differ from its name" pass. [test]
- **FRAG-3-04**: The test "a file with syntax that the installed TypeScript cannot read" of test/core/ssot-fragments-check.test.ts passes. [test]

---

## FRAG-4: The fragments of Go are read

**Derived from**: requirement | **Area**: FRAG

The outermost func (with a receiver, by the name `Type.Method`), type, var and const (a group is one fragment) of a Go file are declaration, and an import with `import _` is a statement. Words and brackets in strings, runes, raw strings and comments do not mislead it. In `_test.go`, only TestX, BenchmarkX, FuzzX and ExampleX are test.

### Acceptance Criteria

- **FRAG-4-01**: The tests of test/core/fragments/go.test.ts pass. [test]

---

## FRAG-5: The fragments of Rust are read

**Derived from**: requirement | **Area**: FRAG

The outermost fn, struct, enum, union, trait, impl, const, static, type and macro_rules! of a Rust file are declaration, a fn of an impl or a trait is a method (`Type.method`), and the items of a mod with a body count as outermost ones by the name `x::item`. use, extern crate and `mod x;` are no fragments. A fn with `#[test]` (`…::test` included) is test wherever the file is, and the items in `#[cfg(test)]` that are no test are not returned.

### Acceptance Criteria

- **FRAG-5-01**: The tests of test/core/fragments/rust.test.ts pass. [test]

---

## FRAG-6: The fragments of shell are read

**Derived from**: requirement | **Area**: FRAG

A shell file is read by the grammar of bash, and the outermost definitions of functions (`name() {` and `function name`) are declaration, and the other outermost statements are statement. Nested here-documents, quotes, `$( … )`, case, if and the like are passed over correctly. In a test file, the blocks `@test` of bats are test, and in a file that is not of bats the outermost functions `test_*` are.

### Acceptance Criteria

- **FRAG-6-01**: The tests of test/core/fragments/shell.test.ts pass. [test]

---

## FRAG-7: The fragments of Python are read

**Derived from**: requirement | **Area**: FRAG

The outermost def, async def and class (with their decorators) and assignments (named by the left side) of a Python file are declaration, a def in a class is a method, and `if __name__ == '__main__':` and the like are statement. import is no fragment. Strings in triple quotes are passed over correctly. In a test file, the outermost `def test_*` and `def test_*` in a `class Test*` (`Class.method`) are test.

### Acceptance Criteria

- **FRAG-7-01**: The tests of test/core/fragments/python.test.ts pass. [test]

---

## FRAG-8: The fragments of PHP are read

**Derived from**: requirement | **Area**: FRAG

The outermost function, class, interface, trait, enum and const of a PHP file are declaration, and methods are method. `<?php`, namespace, use, declare and the forms of require and include are no fragments. Here-documents and nowdocs are passed over. In a test file, the methods of a class that extends TestCase whose names begin with test, or that have the attribute `#[Test]`, are test.

### Acceptance Criteria

- **FRAG-8-01**: The tests of test/core/fragments/php.test.ts pass. [test]

---

## FRAG-9: The fragments of Swift are read

**Derived from**: requirement | **Area**: FRAG

The outermost func, class, struct, enum, protocol, extension, actor, let, var and typealias of a Swift file are declaration, and func, init and subscript in a type or an extension are method. In a test file, `func test*` of a class that extends XCTestCase, and a function with `@Test`, are test.

### Acceptance Criteria

- **FRAG-9-01**: The tests of test/core/fragments/swift.test.ts pass. [test]

---

## FRAG-10: The fragments of C are read

**Derived from**: requirement | **Area**: FRAG

The outermost definitions and declarations of functions, struct, union, enum, typedef, global variables and macros of `#define` of a C file (.c or .h) are declaration, and what is in `#if` and `#ifdef` counts as what is outside. `#include`, `#pragma` and the guard against a second include are no fragments. In a test file, the outermost functions whose names begin with `test_` are test.

### Acceptance Criteria

- **FRAG-10-01**: The tests of test/core/fragments/c.test.ts pass. [test]

---

## FINGERPRINT-1: The fingerprint of a fragment is the hash of its tokens without the comments and the white space

**Derived from**: requirement | **Area**: FINGERPRINT

The content of a fragment is identified by the sha256 of the sequence of its tokens. The reader of each language (FRAG-3 to FRAG-10) gives the tokens, and src/core/fragments/common.ts is the one place that computes the hash. Comments (the lines of `@implements` and `@verifies` included, those of the next paragraph aside), the white space between tokens and line breaks without a meaning are not in the sequence. A string, a template string, a here-document, a regular expression, what is outside `?>` of PHP and a text of JSX are one token each, with the white space inside. The line endings (CRLF and LF) are told apart nowhere, as they change with the settings of a checkout (they are made one before the reading, so they have no effect on the ends of the fragments either). Two sequences of tokens that only white space tells apart (such as `a+ ++b` and `a++ +b`) are different sequences.

A comment that changes what a tool does is in the sequence as a token. `//go:…`, `//export …` and `// +build …` of Go, and the annotations of PHPUnit in the doc comments of a test file (those that PHPUnit had until version 11 and that decide which tests run and how, such as `@dataProvider`, `@depends`, `@requires`, `@test` and `@before`) are tokens of the fragment that comes next. In TypeScript and JavaScript, `@ts-ignore`, `@ts-expect-error`, `@vite-ignore` and the comments of webpack for an import (`webpackChunkName: …`) are tokens of the code after them. The comments before the first statement that hold for the whole file (`@jsx` and the others that begin with it, `/// <reference …>`, `@ts-nocheck`, `@vitest-environment` and `@jest-environment`) are part of the file header (FINGERPRINT-6).

A layout that has a meaning is in the sequence as a mark that is no token.
- Go, TypeScript, shell and Python: the end of a statement. `;` and a line break that ends a statement are the same mark (in Go by the rule of the automatic `;`, in TypeScript by the ends of the statements and of the members of types in the syntax tree, in shell by the line breaks that the reader takes as the end of a command, and in Python by the end of a logical line). `,` between the members of a type of TypeScript is the same mark, and an end before `}` is left out. Of shell, the end before `;;` and the `(` before a pattern of `case` are left out too.
- Python: each step of the indentation in or out, and the place of a method in its class (the order of the fields and the methods). The width of the indentation makes no difference.
- C: the end of a line of the preprocessor, and the start of the definition of a macro with arguments (`F(` and `F (` are different).
- Swift: whether an operator is a prefix, a postfix or an infix one (white space decides it), and that a `(` or `[` at the head of a line does not continue the expression before it. `;` is the same as a line break and is no token. A line such as `#if` is one token.
- Rust and PHP: none. The reserved words of PHP are the same in upper and lower case.

These are the known limits.
- A change of the form alone changes the value: a trailing `,`, the kind of the quotes of a string, the white space in a docstring and in `{…}` of an f-string of Python, `if a: b` on one line or on two, the indentation of a text of JSX over several lines, the white space in `$(( ))` and in backquotes of shell, and `>>` and `> >` of Swift.
- A change of the content does not change the value: other comments that a tool reads (the declaration of the encoding of Python, and directives of a linter), the white space between tokens that a macro turns into a string (`#x` of C and `stringify!` of Rust), and CRLF and LF in a string.

The fingerprint is computed when it is read. The hash of a record of the review context ssot-trace (REVIEW-1215) is another value, which identifies the text that was given to the judge, and does not use it.

### Acceptance Criteria

- **FINGERPRINT-1-01**: The tests "is the same after a change of %s only" (layout, comments and line endings) of each of the eight languages of test/core/fragments/fingerprint.test.ts pass. [test]
- **FINGERPRINT-1-02**: The tests "is another after a change of %s", "tells %j from %j" and "is another after a change of any one token, taken at random" of each of the eight languages of test/core/fragments/fingerprint.test.ts pass (the value changes with a change of one token, of white space in a string, and of a line break or an indentation that has a meaning). [test]
- **FINGERPRINT-1-03**: The tests "takes as the same code", "tells apart" and "reads the same fragments with the same values from CRLF" of test/core/fragments/fingerprint.test.ts, and the one that sees that a comment that no tool reads does not change the value, pass. [test]

---

## FINGERPRINT-2: A fragment inside another one is not in the fingerprint of the outer one

**Derived from**: requirement | **Area**: FINGERPRINT

The fingerprint of a fragment such as a class or an impl is computed without the tokens of what is a fragment itself, such as its methods. The fragments inside have fingerprints of their own, so a change of a method alone changes the value of the method only, and a change of a field alone changes the value of the class only. The value of a test file that has no test unit and is one test as a whole (TRACE-9) is computed from the tokens of its statements and imports, without its declarations (the helpers of the test).

### Acceptance Criteria

- **FINGERPRINT-2-01**: The tests "the fingerprint of a fragment that holds others" (ts, python, php, swift and rust) and "the fingerprint of a test file without a test" of test/core/fragments/fingerprint.test.ts pass. [test]

---

## FINGERPRINT-3: The canonical JSON and the hash are computed in one place, which the records of review and the fingerprints both use

**Derived from**: requirement | **Area**: FINGERPRINT

canonicalJson, which turns a value into JSON with the keys of its maps sorted at every depth, and the sha256 of a string are in src/utils/canonical.ts only. The packets and the records of review (REVIEW-1202 and REVIEW-1208), the fingerprint of a fragment (FINGERPRINT-1) and the fingerprint of an item (FINGERPRINT-5) all use them. The hashes of the records of review of the published version 0.21.1 do not change.

### Acceptance Criteria

- **FINGERPRINT-3-01**: The tests of test/utils/canonical.test.ts pass (the same value gives the same string whatever the order of its keys, another value, type or order of a list gives another string, and the sha256 is the known value). [test]

---

## FINGERPRINT-4: The fingerprint of a file that is not read into fragments is the hash of its whole text

**Derived from**: requirement | **Area**: FINGERPRINT

A file of files (YAML, SQL, a template, a Dockerfile and the like) is not read, and what is a comment in it and which white space has no meaning is not known, so its fingerprint is the sha256 of its whole text. Only the difference of the line endings is taken out, and a change of a comment, of white space or of the line break at the end changes the value.

### Acceptance Criteria

- **FINGERPRINT-4-01**: The test "the fingerprint of a file that is not read fragment by fragment" of test/core/fragments/fingerprint.test.ts passes. [test]

---

## FINGERPRINT-5: Requirements, design items and decisions have a fingerprint for each unit of their commitments

**Derived from**: requirement | **Area**: FINGERPRINT

The units of an item are its text (name and description of a requirement, statement of a design item and of a decision), each of its acceptance criteria, values, appliesTo, and of a requirement acceptsInput when it is true and rigor (the name of a level of strictness), and the sha256 of the canonical JSON of the value is computed for each unit. A unit without a field and empty values have no value. title, rationale, notes, basis, confirmation, priority, type and the relation fields, and evidence of an acceptance criterion and of each entry of its verificationMethods (the record that is written after the verification), are no commitments and are left out. The other fields of an acceptance criterion are in, also those that are added later. The value does not change with the way the YAML is written (quotes, the order of the keys, folding, comments, and the line break at the end that the form of a block adds) or with the order of the lists whose order has no meaning (languages, dialects and values).

### Acceptance Criteria

- **FINGERPRINT-5-01**: The tests of test/core/ssot-fingerprints.test.ts pass (after a change of the form alone all units have the same value, and after a change of one place of a commitment only that unit changes). [test]

---

## FINGERPRINT-6: The imports that a fragment uses are tied to it by their names

**Derived from**: requirement | **Area**: FINGERPRINT

An import is in the tokens of no fragment. When the tokens of a fragment hold a name that an import binds, that name and what it stands for (the module and the name in it) are an import of the fragment. The readers of ts, go, python, rust and php take the names from all forms of import of the language (aliases, lists and nested ones).

A line that holds for the whole file (the `#!` line, `//go:build` and `// +build` of Go, and the comments of TypeScript and JavaScript for the whole file) is taken as an import of every fragment of the file. For `import "C"` of cgo, what it stands for includes the C code in the comment right before it.

What cannot be tied by a name is counted for each file, as places where the values of the fragments do not tell a change. These are an import whose names do not appear in the code (such as `import *` and a trait of Rust), the declarations of a package and a namespace, a re-export of another file, #include and the lines of the preprocessor outside the fragments of C, an import of Swift, and the braces of a mod of Rust.

### Acceptance Criteria

- **FINGERPRINT-6-01**: In "are those whose names it holds, and the rest is counted" (eight languages) of test/core/fragments/imports.test.ts, the list of the imports of each fragment is right in both the names and what they stand for. [test]
- **FINGERPRINT-6-02**: In the same test, the number of the imports that no name ties and of the places of code outside the fragments is that counted by hand, and it is 0 in "are none that is not seen in a file whose code is all in fragments and in imports that they use". The test "give the lines that are of the whole file to every fragment" passes. [test]

---

## FINGERPRINT-7: What a fragment uses is told by the reader of its language, and followed in one place for all languages

**Derived from**: requirement | **Area**: FINGERPRINT

The code that a requirement rests on is found from the fragments that are tied to it (FINGERPRINT-11), by what each fragment uses, and by what these use in turn. src/core/premises/graph.ts is the one place that follows it. The reader of a language only tells what one fragment uses and what a file does when it is loaded, so that the reader of another language is added without a change of the rest. Every file that git tracks is a part of the graph, whether the settings name it or not. A file that is no code is one block.

These are the rules.
- A name stands for the fragment that declares it, through the imports and the files that give it on to others.
- A string that is the name of a declaration of the same language stands for that declaration, as a tool may call it by its name.
- A path that is written in a string, in the parts of a string between white space and quotes, or in the strings of one call that follow one another, stands for the file or for all files below the folder. What a function of path, url, fs, child_process or worker_threads is given is a path also when it is one word, and when the function has another name (`promisify(exec)`, `const { readFile } = fs.promises`). Its text is put together from strings, templates and constants up to the first part that is in a variable, and then stands for the folder that is known (`join(FIXTURES, name)` for all of the folder). It is read from the root of the project and from the folder of the file that begins it. A path of dots only (`../..`) names nothing.
- A fragment comes with what its file does when it is loaded, and with what the files that its file imports do, and so on: the outermost statements, the variables whose first value is made by a call, and the classes with a decorator or a static part.

src/core/premises/ts.ts is the reader of TypeScript and JavaScript. It makes one program of the type checker of the installed typescript for all files, so that a class of one package is found for an interface of another. For a member of a value (`x.save()`, `x.save` as a value, `const { save } = x`), it takes the member of every class and object of the project that can be assigned to the type of the value, and of every place that puts one in such a value (`x.save = …`). An object may have more members than the type. Which of them have the names that the type needs is looked at first, as the names are compared much faster than the types. A type parameter is taken by its bound, and the parameters of a generic type or class by `any`. A value that is said to be of another type (`as`, `x is T`) may be what it was before too. A class comes with its methods that are called without their names (a constructor, `toString`, `toJSON`, an iterator, a getter), and with those that a type outside the project has.

A declaration file (`.d.ts`) has the types only. The script beside it with the same name comes with it. A module that the test tool is told of (`vi.mock`, `jest.mock`) comes with its mock in `__mocks__`.

The settings of a file are those of the nearest tsconfig.json for the modules that it imports. The types of all files are read with the settings that most files have. Files that git does not track are not read, so that a build output changes nothing. A package that is asked for and not installed is an error, as the types would be others after the installation.

### Acceptance Criteria

- **FINGERPRINT-7-01**: Of the rows of test/review/premises-ts.test.ts, the state of the requirement changes with each change of what the code uses, and with no change that stands beside it. [test]
- **FINGERPRINT-7-02**: The test "a block that is added to the range, or gone from it" of test/review/premises-ts.test.ts and the tests of test/core/premises/graph.test.ts pass (graphs made at random, with circles, compared with a slow and simple way to follow them). [test]

---

## FINGERPRINT-8: What is not decided widens the range, and has its place and its reason

**Derived from**: requirement | **Area**: FINGERPRINT

A range is never made narrower without a word. Where the code does not tell what is used, the range is every declaration of the name (name), all of a file (file), of a folder (folder), or all files (all), and the place is reported with the reason. A name that is declared nowhere in the project widens nothing. The reader has to report each such place, and the graph takes the range. Whether something was found is told in one place for each kind of use, by what was found and not by how the code is written:
- of a path, by the graph, which knows the files;
- of a member that is called, by the declarations and the members that were found. A call for which there is neither the code of a declaration nor any member is not decided;
- of the types, by whether their errors are told. In JavaScript that is not checked, and on a line whose errors are ignored, a type is not believed;
- of a value that leaves the code that is read, by its type: with it go the methods of all that it may be and of all that is in it.

| Reason | Range | When |
|---|---|---|
| receiver-unknown | name | A member of a value whose type is `any` or `unknown`, in JavaScript without `checkJs` and `@ts-check`, or on a line whose errors are ignored, and a member that is called and of which no code is found |
| member-unknown | name, all | A member whose name is made (`x[name]()`). All files when the type of x is not known either |
| escapes | name | An instance or a class that goes to code outside the project, or to what has a type that it does not fit or that says nothing (`any`), by itself or in an object, a list or the result of a function: all of its methods |
| namespace-value | file | `import * as a` that is used as a value |
| import-unknown | folder, all | `import()` or `require()` of a name that is made. The folder when the name begins with it |
| import-missing | file, all | An import of a file that is not there, and types with values whose script is not found: all files. An import of a name that the file does not have: the file |
| build-output | all | A path that .gitignore of the project ignores, as a file or as a folder. Whether it is there makes no difference |
| evaluated | all | `eval` and `new Function` |
| global | all | A function that is assigned to a global, or to a member of what is imported |
| no-reader | all | A file of a language whose uses are not read. These are all languages but TypeScript and JavaScript |

The range of all files leaves out the SSOT, the folder of the review, the documents, the licence, the changelog, and the settings of git, linters and formatters. With the evidence in it, an evidence that is written would change the state that it is of.

Two kinds of places are not widened, as every requirement would change with every change: a file that is read by a path in a variable (a path of which no file and no folder is found, or whose beginning is not known; also a file outside the project that is imported), and a process whose command, or whose script as the first argument that is no option, is in a variable. The first value of a variable that is not constant is taken, and the path is still not decided. They are listed (CONFORM-5).

### Acceptance Criteria

- **FINGERPRINT-8-01**: For each form of "widening" of test/review/premises-ts.test.ts, a decided form widens nothing, the form widens one place with its reason and its line, the state changes with a block of the range that is named nowhere, and it does not change with what is outside the range. [test]
- **FINGERPRINT-8-02**: The tests of "what TypeScript needs to tell the callees" of test/review/premises-ts.test.ts pass (without a tsconfig.json, and with a package that is not installed). [test]

---

## FINGERPRINT-10: The way in which the content is read has a number for each language, which is a part of the state of a requirement

**Derived from**: requirement | **Area**: FINGERPRINT

The reader of each language, of a file that is not read into fragments, of the items of the SSOT and of what the code uses (graph) has a number of its way of reading, in one list (READING of src/review/state.ts). The state of a requirement holds the numbers of what it is made of only. A number is raised with a change of the reading that gives the same content another fingerprint, so that what an upgrade of speckeeper changed is told from a change of the project, and only the requirements that have content of this language are concerned.

### Acceptance Criteria

- **FINGERPRINT-10-01**: The test "is told by the promises, the blocks, the tests with their helpers, and the heads of the files" of test/review/verification-check.test.ts passes (a requirement has the numbers of its own languages only). [test]

---

## FINGERPRINT-11: The state of a requirement holds what it is made of and what it rests on, and has one value for the tests and one for an audit

**Derived from**: requirement | **Area**: FINGERPRINT

A state is made of what a requirement is itself and of what it rests on. What it is itself is its subject, with a value for each unit. These are the units of the commitments of the requirement and of the design items and decisions that reach it (FINGERPRINT-5), the fragments that name them, the fragments of the tests and of their helpers, each other file that a line gives to them by items (files, generated, vendored, and the files of testSupport in no fragment language; a whole file is one unit), and the file header of each file of these fragments (the imports that they use and the lines that hold for the whole file; FINGERPRINT-6). The name of the unit of a fragment has the IDs of the items that reach the requirement, so that a change of the item that it names is seen too. The value of a fragment is made of its fingerprint and of the IDs that lead to the requirement as they are written, so that a test that is tied to another acceptance criterion of the same requirement is another one. Line numbers are left out.

What it rests on, its premises, has one value for each of eight kinds (code, items, packages, generators, config, risks, data and environment), made of the list of all that was reached and not of the values of other states, as the relations can go in a circle. A kind of which the requirement has nothing is null. This version reads three kinds. The code is what the fragments that are tied to the requirement use, directly or by other code, without these fragments themselves (FINGERPRINT-7 and FINGERPRINT-8). The items are those at the end of dependsOn, uses, refines and includes of the requirement and of the items that reach it, those at the end of satisfies of a requirement (its use cases), and those that these rest on in turn. The relations traces and relatedTo, and satisfies of a design item, say nothing of what a change means, so they are not followed. The data are the files of testData whose items reach the requirement. The other five kinds are null for every requirement, and a change of them is not told.

Two values are made of a state. The one for the results of the tests leaves out risks, and the one for an audit leaves out environment. The documents of docs that implement an item by a mark (`<!-- @implements <ID> -->`) are in no state. The summary gives their number.

### Acceptance Criteria

- **FINGERPRINT-11-01**: The test "are of the subject alone, for the tests, and for an audit" of test/review/evidence.test.ts passes (each kind of premise is changed one at a time). [test]
- **FINGERPRINT-11-02**: The tests of "a change of what a requirement rests on" of test/review/verification-check.test.ts pass (a file of testData that is changed, new or gone, a file whose bytes are no text, a file that several requirements share, each relation, a circle, a use case, and what is not followed). [test]

---

## EVIDENCE-1: An evidence of the verification is one file that is written once and never changed

**Derived from**: requirement | **Area**: EVIDENCE

An evidence is written to `<folder of review>/evidence/<ID of the requirement>/<kind>-<first 16 digits of the value of the subject>-<sha256 of the text of the file>.yaml`. It holds the state that it is of (the value for an audit, the numbers of the reading, the units of the subject one by one, and one value for each kind of the premises but the environment), what was found, the version of the tool, the commit and the time. The version, the commit and the time are for the people who read it, and nothing is judged by them. It is written in one place (formatEvidence), in a fixed order, so the same evidence is the same file, and a file that is there is not written again. A new result is a new file, so two branches do not touch the same file. No command changes or removes a file.

A file counts as no evidence, and fails, when its text is not that of the hash in its name, when it does not have the form of an evidence, and when it is in the folder of another requirement. The line endings are not told apart, as they change with the settings of a checkout. This finds mistakes only, and does not tell who wrote the file. When a file is removed, the version control tells it, and check does not. Without the approval of the current content an audit is missing. Without a bad result nothing is missing, and without the approvals of an earlier text the reason of the change since then is not asked for any more.

An evidence has at most one signature, with the role (author or audit), the ID of that role (roleId; the ID of an Instance of speckeeper.role; it may be left out), the fingerprint of the key and the signature (the armor of ssh-keygen). No name is written. A signature is over the canonical JSON of the role, its ID when it is written, and the whole evidence but its signature. No fields are picked, so a field that is added is covered too, and a signature cannot be used again for another evidence or role. It depends on the file alone and not on the commit that is checked out, so it stays valid after a rebase and a merge. This design item does not include making or checking a signature.

review.dir is a path relative to the root of the project, or an absolute path, which may be outside the project. speckeeper writes the files of the evidence, so the check of the inventory of the fragments does not ask to put them in a role. rebaseline and prune of review, and the check of review in lint, do not deal with them.

### Acceptance Criteria

- **EVIDENCE-1-01**: The tests of "an evidence file" of test/review/evidence.test.ts pass (a file that is changed by one letter, renamed or moved is a problem, the line endings are not, and a file that is there is not written again). [test]
- **EVIDENCE-1-02**: The tests of "the text that a signature is over" of test/review/evidence.test.ts pass. [test]
- **EVIDENCE-1-03**: The tests "reads and writes the evidence in a folder outside the project, by an absolute path" and "asks for no role of the evidence in the inventory, and says nothing without the setting" of test/review/verification-check.test.ts pass. [test]

---

## EVIDENCE-2: There are three kinds of evidence, made from the answers to what --emit of review writes

**Derived from**: requirement | **Area**: EVIDENCE

The kinds are an audit of a state (approved or returned), a judgment of the impact of a change of the premises (unaffected or reaudit), and the evidence of who made a state (authored). The results of the tests are no files of the evidence (EVIDENCE-3).

- An audit has in answers the names of the bad results that it settles, and in accepted what the requirement lacks and the audit accepts, with the reason and the basis. What is accepted counts only when the audit has the signature that the level asks for, and never at the level recorded. This version shows it nowhere and lets no other failure pass by it.
- A judgment of an impact has in from the value of the approved state, and in changes what differs from it.
- An evidence of who made a state has in from the names of the evidence of what the state was made of, and a reason, a basis and the numbers of the requests when a commitment of the requirement was changed. Two branches may each write one from the same start.

At the level audited, an audit counts only when its key is none of those who made what it read. Those are told by the signatures of the evidence of the current subject and of every one that no other names in from, and from there back by from to the first approved state. So a maker stays one of them when from leaves the evidence out. Whether an earlier state is approved is told by the same rule, beginning with none, until no more is found.

`review --emit` writes a packet of the check verification for each evidence that a requirement lacks, and `--force` those of an audit and of who made it for every requirement. A packet has what is to be read (the text of the requirement and of the items, the code and the tests that reach it, the paths of the other files, the items that it rests on, and what changed since the approved state), the bad results without an answer, and at its end the form of the answer, with answers and from filled in. The requirements whose premises changed in the same way share one packet of the kind impact. Each may have its own answer, and one answer may be given for several of them, as the change that it judges is the same. This is so for the kind impact only. The answer for several is a file with the name of the packet, and names each requirement by its ID. There is no way to write all of them in short, so that nobody judges a requirement without having named it. The packet has the list of the IDs in a second form, to be copied and made shorter.

`review ingest` takes an answer for several apart, and reads each part as an answer of its own. Each requirement gets its own evidence, in the same form. No field tells the answer that it came from, as the evidence of one answer has the same changes, result, note, commit and time. When the answer names a requirement that the packet does not have, nothing of it is taken. A requirement that has a judgment of the same change and state already is one of the packet still. With the same result it counts as taken before, so an answer can be corrected and made longer, and with another result nothing of the answer is taken, as only an audit changes that. An answer of a single requirement that is given again is read in the same way. Two answers of one run with different results are both written, and the one that asks for an audit counts. The requirements of the packet that have no answer are named, and check reports them as before.

`review ingest` makes the evidence from the current content, and only when the value of the current content is packetHash of the answer. As an evidence stays for good, it writes none for an answer with an unknown field, with the name of a file that is not there, without the reason and the basis that are asked for (CONFORM-1), or with them where they are not asked for, and it goes on with the other answers. Of the texts of a requirement one is allowed to have no reason, and with a needless reason for the first text a later one would be the one without. An answer that was taken before is written no second time. A bad result that an approval answered and that is found again is another finding, so it is written again. The evidence has no signature.

No LLM judges this check. review without `--emit` and `--show-packet` does not deal with it. The ID verification is reserved only when ssot.verification is set, and a declaration of a check with the same ID is then an error of the config. The setting review is not needed.

### Acceptance Criteria

- **EVIDENCE-2-01**: The tests of the group "the level audited" of test/review/conformance.test.ts pass (makers in one line, in two branches, with a line left out, and after going back to an earlier state). [test]
- **EVIDENCE-2-02**: The tests of "the forms of the answers" of test/review/conformance-check.test.ts pass. [test]
- **EVIDENCE-2-03**: The tests "are there for each evidence that a requirement lacks, with what is to be read for it, and for no other", "lists the other files of a requirement without their text, and what it rests on with it" and "is written once while it is open, and again after an approval answered the first one" of test/review/evidence-packets.test.ts pass. [test]
- **EVIDENCE-2-04**: The tests of test/review/evidence-packets.test.ts whose names begin with "refuses an answer" pass. [test]
- **EVIDENCE-2-05**: The tests of "the check of the verification in the review" of test/review/evidence-packets.test.ts pass. [test]
- **EVIDENCE-2-06**: The tests of "an accepted gap" of test/review/conformance.test.ts pass. [test]
- **EVIDENCE-2-07**: The tests of "a judgment of the impact of a changed premise" of test/review/evidence-packets.test.ts about one answer for several requirements pass (all requirements of a packet, a part of them, one that was taken before, one with an answer of its own, a name that is not in the packet, a way to write all in short, and an audit). [test]

---

## EVIDENCE-3: The results of the tests count for the state in which they were taken, requirement by requirement

**Derived from**: requirement | **Area**: EVIDENCE

When a line of results has testedState, the path of the output of `check --format json` that the job of the tests wrote before it ran them, the results of that line count for each requirement whose value for the tests in that file is the current one, whatever the commit is. They count for no other requirement, also when a test is of an item that two requirements share. The JSON lists each block once with its value, and for each requirement the places of its blocks in that list. They are used only to name what changed since the run.

A requirement has passed tests when every test of it has results of its current state that all passed. When one of them failed or was skipped, the bad one is taken. When the results are told apart by the language (COVER-6), a failure in a language that the item does not apply to is none of its requirement, as in the failures of the tests. An item that reaches no requirement has no state, so the results of its tests always count. The results of a line with testedCommit (COVER-14) are of the current state when they are of the current commit. The results of a line without either field tell nothing about the state. A line has only one of testedState and testedCommit, and testedState needs ssot.verification, which gives the states.

When the file cannot be read or holds the state of no requirement, the results count as no result, and check fails with the reason (RESULT-009). Whether the job wrote the file before it ran the tests is the responsibility of the job, as with testedCommit.

### Acceptance Criteria

- **EVIDENCE-3-01**: The test "count in another commit for a requirement whose state is the same" of test/review/conformance-check.test.ts passes. [test]
- **EVIDENCE-3-02**: The test "are not taken when one of them failed, whatever the audit says" of test/review/conformance-check.test.ts passes. [test]
- **EVIDENCE-3-03**: The tests of "the results of the tests" of test/review/verification-check.test.ts pass (an item that two requirements share, an item that reaches no requirement, a requirement that is verified otherwise than by a test, a test without a result, languages, two runs, results of which nothing tells the state, results of a commit, and a file without states). [test]

---

## CONFORM-1: Whether a requirement conforms is judged each time from its state, its evidence and the results of its tests

**Derived from**: requirement | **Area**: CONFORM

With ssot.verification, check judges every requirement each time, in one place (assessConformance), and writes the judgment nowhere. A requirement conforms when it lacks nothing. All that it lacks is reported, not the first only, one failure for each, and what another failure says already (a test that failed, a requirement without a test) is not said again.

- Passed tests of its current state (EVIDENCE-3). A requirement that is verified otherwise than by a test, or by a record in place of the test, lacks none when no test at all is tied to it. A test that is tied to it, or to an item that reaches it, has to pass also then. A test that passes after a change brings no audit back.
- An audit that approved its current state, or a judgment of the impact of the change since then (CONFORM-4), and an answer to each bad result (CONFORM-3).
- At the level audited, an evidence with a checked signature of who made its current subject.
- A reason and a basis for each change of its own commitments. Of the versions of its commitments that an audit approved and the current one, each needs an evidence of who made it with a reason and a basis, but for one, as the first has no change to give a reason for. This holds at every level, an approval of the new text does not settle it, and going back to the first text asks for nothing. A change of the design items and decisions alone asks for no reason. Whether the requirement became weaker is not judged.
- For a requirement that has evidence and is no longer in the SSOT, an evidence with the reason and the basis of its removal.
- The files that its evidence names in from and in answers.

The basis has the form of basis of a requirement, and the kind none is not accepted. It is not accepted either when every entry of the basis is the path of code (a file of files included), a test, a helper of the tests or a generated file of the project, or a folder whose tracked files are all such files. The path is compared after it is resolved from the root of the project, so another way to write it (`src//a.ts`, an absolute path, `file:`, a line after it) makes no difference. A path among other words, a glob, a list of lines (`src/a.ts:3,5`) and a path with a version (`src/a.ts@abc123`) are not read as a path, so they are accepted.

When no code at all is there to compare, check fails. Without the setting, no evidence is read.

### Acceptance Criteria

- **CONFORM-1-01**: The tests of "a change of the state, with tests that passed after it" of test/review/conformance.test.ts and of "a change of a requirement, its design, its code or its tests" of test/review/verification-check.test.ts pass. [test]
- **CONFORM-1-02**: The tests of "the reason of a change of the requirement" of test/review/conformance.test.ts and the test "needs a reason and a basis in the answer of who changed it, whoever approves the new text" of test/review/evidence-packets.test.ts pass. [test]
- **CONFORM-1-03**: The tests "takes no basis that is only code of the project, in whatever way its path is written", "takes no reason where none is asked for, so that the first text is the one without" and "is refused without a reason when the requirement is gone, and is no more a lack with it" of test/review/evidence-packets.test.ts pass. [test]

---

## CONFORM-2: The settings decide which signature an audit needs and what each kind of change asks for, for each level of strictness

**Derived from**: requirement | **Area**: CONFORM

ssot.verification has a level and a policy. The level is the signature that an audit and a judgment of an impact need. recorded asks for none, signed for a checked one, and audited for a checked one by a key of none who made what was read (EVIDENCE-2). Each level asks for all that the ones before it ask for. Until signatures can be checked, signed and audited fail for every requirement. To make the choice of recorded visible, the first line of the summary has, at every level, the name of the level, what it asks for and the number of the audits and judgments without a checked signature.

The policy says for each part of a state (subject, premises, data, environment and reading) what a change asks for, test (a run of the tests), audit (a new audit) or impact (a judgment of the impact). Without a value, subject asks for test and audit, premises, data and reading for test and impact, and environment for test. When a part has both audit and impact, audit holds. Each part has to have test, as the results of the tests count only when the value of the whole state is the same. The subject takes no impact, as a change of what was audited itself is settled only by a new audit, and the environment takes neither, as the state for an audit does not hold it. A setting that does not follow this is an error of the config (CONFIG-1).

ssot.rigor has levels of strictness, whose names the user decides. A requirement names one in its field rigor. The values of verification that the level gives take the place of those of ssot.verification, and those that it does not give stay. The name of the level is a commitment of the requirement, and what the level asks for is not, so a change of the settings alone gives another judgment of the same evidence. A requirement that names a level that is not in the settings fails, with its file and the levels that there are, and the others are not concerned.

A failure says what is lacking and by what. An audit that is lacking after a change says which side changed, the requirement, the design or the code (the tests included), what changed with its name and its place, and, for a changed commitment, the fragments and the tests that are tied to that item. The changes are those since the approved state that differs least. The summary has the values of the policy and the number of the requirements for each lack, and the JSON has for each requirement its values, its blocks, what it lacks, and the level of strictness with what it was judged by.

### Acceptance Criteria

- **CONFORM-2-01**: The tests "gives the judgment of each requirement in the JSON in the form of the contract, with the values of the policy and each block once" and "says the level, what it asks for and the policy in the text, and counts the audits without a signature at every level" of test/review/verification-check.test.ts pass. [test]
- **CONFORM-2-02**: The tests "fails the requirement of the strict level alone, of two that lack the same", "is another judgment of the same evidence after a change of the policy" and those whose names begin with "refuses" of test/review/verification-check.test.ts, and the test "fail the requirement that names one that is not there, and no other" of test/review/conformance-check.test.ts pass. [test]
- **CONFORM-2-03**: The tests of "the levels of ssot.verification" of test/review/evidence-packets.test.ts pass. [test]

---

## CONFORM-3: Of results that contradict each other, the bad one holds until an approval answers it

**Derived from**: requirement | **Area**: CONFORM

A returned audit and a judgment that asks for a new audit hold for every state of the same subject, whatever the premises are, and with or without a signature. While one of them has no answer, no approval and no judgment of an impact counts for that subject, so a change of the premises alone does not lead around it. An approved audit that names it in answers and has the signature that the level asks for answers it. After a change of the subject a new audit is needed anyway, so the bad result does not hold for the new subject.

Neither the time nor the order of the files is read, as both can differ between two branches that are merged.

### Acceptance Criteria

- **CONFORM-3-01**: The tests of "a bad result on the way from the approved state" of test/review/conformance.test.ts pass, each with the evidence in several orders. [test]

---

## CONFORM-4: A change of the premises alone asks for a judgment of its impact from the approved state

**Derived from**: requirement | **Area**: CONFORM

When the subject is the one that an audit approved and the premises, the data or the way of reading differ, a judgment of the impact is asked for, from this approved state to the current one. No evidence is made without an audit, and two judgments in a row do not add up, so the whole difference from what was approved is always the one that is judged. When several approved states have the same subject, the one that differs in the fewest kinds is taken. A change of the subject is settled by no judgment of an impact. Of the code, the changed blocks are named (CONFORM-5). Of the other kinds, only the kind is named.

### Acceptance Criteria

- **CONFORM-4-01**: The tests "takes a judgment from the approved state to the one of now, and none of two in a row" and "takes no judgment of the impact for a change of the code of the requirement" of test/review/conformance.test.ts pass. [test]
- **CONFORM-4-02**: The test "asks for the tests and a judgment of the impact after a change of a file of testData, a new one and one that is gone, and for no audit" of test/review/verification-check.test.ts passes. [test]
- **CONFORM-4-03**: The tests of "a judgment of the impact of a changed premise" of test/review/evidence-packets.test.ts pass. [test]

---

## CONFORM-5: A failure names the code that changed and the way to the requirement, and the summary counts how wide the premises are

**Derived from**: requirement | **Area**: CONFORM

An evidence holds one value for all the code that a requirement rests on. When this value differs, check reads the content of the commit that the evidence names in the same way as the current content, in a folder that it removes again, and compares the two. A package of the project that node_modules has by a link is read from the commit too. Below the failure, each block that was changed, added or removed has a line with the way from it to the requirement, up to ten blocks and the number of the others. The way is the shortest one, the same in each run, and one without a widened place when there is one. A widened step has its reason and its place. When the lock file has another version of typescript, one more line says so, as another version may tell other callees of the same code. The packets of review have the same lines, and an evidence of the kind impact has the names of the changed blocks with their values.

Without the commit (a shallow clone, or a commit that is gone after a squash), and when the commit does not hold what was approved (the evidence was written before the commit), the failure says only that the code changed. The judgment itself needs no commit.

The summary has, for each language, the number of the blocks of the project, of those that a requirement rests on besides its own, of those that are there for a requirement only by widening, and of the widened places. It also has the languages whose uses are not read, the number of the places that are not decided and not widened, and the number of the tracked files that no requirement rests on. With --verbose they are listed, and the JSON has all of them (verification.premises).

### Acceptance Criteria

- **CONFORM-5-01**: The tests of "the way to a changed premise" and "the judgments of one change are shown in one packet, and written for each requirement" of test/review/conformance-check.test.ts and of "what the summary has of the premises" of test/review/premises-ts.test.ts pass. [test]

---

## COVER-1: A design item and a decision have an implementation fragment and a test in each language that they apply to

**Derived from**: requirement | **Area**: COVER

When ssot has the field coverage, each design item and each decision is counted by whether it has an implementation in each language of appliesTo (in a fragment language, a fragment that names its ID by `@implements`; for file, a file of files; for doc, a document of docs). In a fragment language, a test that names its ID or one of its acceptance criteria by `@verifies` is asked for too (not for an item that is verified otherwise than by a test; COVER-11). check fails for a lacking language, with the ID of the item, the language and what is lacking. The implementation of a decision does not count for the design item that it refines. A helper of a test file does not count as an implementation.

### Acceptance Criteria

- **COVER-1-01**: In "fails a design item without an implementation in one language; the implementation of its decision does not count for it" and "fails a decision without an implementation" of test/core/ssot-coverage.test.ts, a design item with a language without an implementation, and a decision without an implementation, fail. [test]

---

## COVER-2: A requirement has an implementation and a test in each language, through the design items that satisfy it

**Derived from**: requirement | **Area**: COVER

When ssot has the field coverage, each requirement has, in each language of the design items with derivedFrom requirement that satisfy it (and of the decisions that refine them), an implementation fragment of theirs and a test that names the requirement or them. check fails, with the ID of the requirement, for a requirement that no design item satisfies and for one with a lacking language.

### Acceptance Criteria

- **COVER-2-01**: In "fails a requirement that no design item satisfies, and an acceptance criterion without a test" and "negative control: fails a design item and its requirement whose go test names neither them nor their criteria" of test/core/ssot-coverage.test.ts, a requirement that no design item satisfies, and one of a language without a test, fail. [test]

---

## COVER-3: An acceptance criterion verified by test has a test

**Derived from**: requirement | **Area**: COVER

When ssot has the field coverage, each acceptance criterion of a requirement or a design item whose verificationMethod is test has a test that names its ID by `@verifies` (in the mode results, a test whose results all passed). A test of an acceptance criterion counts as a test of its item too. When coverage has criteria error (the default), check fails for an acceptance criterion without a test, and for one whose tests do not cover all languages that it applies to (COVER-10).

### Acceptance Criteria

- **COVER-3-01**: In "5. the acceptance criteria by language and the language of a test" of test/core/ssot-coverage.test.ts, a test of three languages and one of two meet an acceptance criterion of five languages, and a failure of the test in one language, or the lack of a test in one language, leaves it unmet. [test]

---

## COVER-4: In the mode results, only a test whose results all passed counts

**Derived from**: requirement | **Area**: COVER

When mode of coverage is results, a test counts only when one or more results of the result files of results tie to it and all of them passed. A failed result, a failed child test, results that are all skipped, and a test without a result do not count. check fails when there is no result file in results, and for an unknown mode.

### Acceptance Criteria

- **COVER-4-01**: In "fails a test whose result failed, and a test whose subtest failed", "fails a test that was only skipped, and a test without results", "fails the mode results without a result file" and "fails a mode that is not known" of test/core/ssot-coverage.test.ts, each case fails. [test]

---

## COVER-5: The results of the tests tie to the test fragments

**Derived from**: requirement | **Area**: COVER

Each result of the result files of results (the JSON of vitest and jest, JUnit XML and go test -json) ties to a test fragment by its file (without one, when the name of the testsuite of the JUnit XML is the classname and that of a TypeScript or shell file, the test file of the globs of tests of the entry with that path, or whose path ends with it; without that too, the files of the globs of tests of the entry), and by the name of the outermost test (the names of nested suites and of child tests included), the package of Go, the path of the module of Rust or the module of Python. check fails when one name ties to two fragments. Results that tie to no test are counted, and when one or more of them failed, check fails, so that results with a failed test are not called a success (a test in a loop without `@verifies`, a test outside what fragments covers and a failure outside the tests included). They make one failure for each result file, with their number, their titles (one for each outermost title, up to 10), the test file or the package that the result gives, the first line of the failure message (when there is one), and the candidates that the result may be of. A skipped result that ties to no test makes check fail, with its title and the lines of the candidates, only when the file of the result (without one, the files that are compared) has a candidate (once for each outermost title of the results). A candidate is a test with `@verifies` whose title is no string and to which no result of its own ties, an outermost statement with `@verifies` that holds a call of a test (a loop, an if or a const), or an awaited call with `@verifies`. When the result gives no file, results of that test file in another result file do not show that the test of the candidate passed, so it stays a candidate, and when the entry has no tests, the message says to write `{ file, tests }` in results. A result of go test -json gives the name of the function of the test, so it has no candidate. When the failure "cannot be told" of a call of shared tests, or of a `.each` whose title is values only, was reported for the same file, a skip is not reported again, and a failure is. A result that the tool takes for no failure (a failed todo of node:test, and focused and skipped in the status of a file of Jest) is read as skipped. A result that keeps the line of a failure before a rerun is failed, also when a later line passed. Each result file is read once. A call of shared tests (FRAG-3) does not tie by a name, as the titles of the tests in it are not known, and takes all results whose test file is the same and that tie to no other test fragment. When one file has two or more such calls, the same results tie to all of them. A call without a result, and one with one or more failed or skipped results, does not count as passed. A result that gives no test file ties to no call. A test of `.each` or `.for` takes the results that match its title with any string in the place of the values. When there is a test whose title is the same as it is, the result ties to that one, and else to the one whose title has more characters outside the values, and with the same length it fails as a name that ties to two fragments. In the JSON of vitest and jest, only the outermost title of a result is compared with the title of a test, and when each title is given by itself (ancestorTitles), only the whole title matches. In JUnit XML, and in JSON with the full name only, a name that begins with the title of a test matches too, and one that begins with two titles ties to the longer one. For a test of Python, the class of classname is compared too, also when there is a file. When a file or a package of Go failed and none of its results did (a failure outside the tests), the failure ties to all tests in it, and is a failure that ties to no test when it has no test fragment. A result that matches the title of a test does not tie to a call of shared tests, also when that test has no `@verifies`. When a file with a call of shared tests has a test whose title is no string, an outermost statement that holds a call of describe, it or test (a for, an if, a block and the like), or an outermost call without `@verifies` (beforeAll, afterAll, beforeEach, afterEach and the calls of the members of vi and jest aside), it cannot be told of which test the other results are, so the call does not count as passed and fails, with what cannot be told and its line. A `.each` or `.for` with `@verifies` whose title is values only (such as `%s`, which matches any title) fails in the same way and takes no result when the same file has one of these or a call of shared tests. A call of shared tests cannot be told either when the same file has a `.each` whose title is values only. A file with neither does not fail. A file that is one test as a whole (TRACE-9) takes all results that give that file. Without a result, and with one or more failed or skipped ones, it does not count as passed in any language of `@verifies(<language>)`. When the field results is there, and one or more results of a test that names a design item, a decision, a requirement or an acceptance criterion directly failed or were skipped, check fails once, with the name of the test, the IDs that it names, the file and the line. This does not depend on how the item is verified, on whether the field coverage is there and its mode, on whether it reaches a requirement, or on another test of the same language that passed. For a test whose results are told apart by language (COVER-6), the results of each language are seen in all languages that the item applies to. A failure in a language that the item does not apply to is no failure of the item. The languages of `@verifies(<language>)` decide only in which languages a success counts, and do not narrow the languages in which a failure is seen. A failure of a requirement or of the coverage whose only reason is the failure of the same test is not reported, and only counts in the numbers and the unmet IDs.

### Acceptance Criteria

- **COVER-5-01**: The tests "1. the ties of the test results to the test fragments" of test/core/ssot-coverage.test.ts pass (results tie by the file of vitest, the package of go test -json, tests of the entry of JUnit, the path of the module of Rust, the module of Python and nested suites, and a name that ties to two fragments fails). [test]
- **COVER-5-02**: The test "10. a call of tests that another file holds, with @verifies" of test/core/ssot-coverage.test.ts passes. [test]
- **COVER-5-03**: The test "11. the results of a test of .each" of test/core/ssot-coverage.test.ts passes. [test]
- **COVER-5-06**: In "17. a test with a failed or skipped result fails the check, once" of test/core/ssot-coverage.test.ts, a failure and a skip of a test that names a design item, a decision, a requirement or an acceptance criterion directly make one failure with each of the three settings of coverage, there is no failure when the same test passed, and with results told apart by language, a skip in a language that the item does not apply to does not fail, and a failure and a skip in a language that it applies to fail also when the annotation does not name it. [test]
- **COVER-5-05**: The test "15. results that would pass, or fail, a test that they are not of" of test/core/ssot-coverage.test.ts passes. [test]
- **COVER-5-07**: In "a failed or skipped result that ties to no test" of test/core/ssot-coverage.test.ts, failures that tie to no test make one failure for each result file with markers, with results and without the field coverage (a file without a candidate, a file outside what is compared, a loop without `@verifies`, and failures of TestMain of Go, teardown_file of bats, an import of pytest and the loading of a file of Vitest included). A skip that ties to no test fails only in a file with `@verifies` on a test whose title is no string or on a statement that holds tests, and is not reported beside the failure "cannot be told". Passed results, and results that the tool takes for no failure (todo of node:test, focused and skipped of Jest, and flakyFailure), do not fail. [test]
- **COVER-5-04**: The test "12. a test file without a test unit, one test by the annotation at its head" of test/core/ssot-coverage.test.ts passes. [test]

---

## COVER-6: The fragments of a glob that generates the code of other languages, and the generated files, count for the languages of their targets

**Derived from**: requirement | **Area**: COVER

The fragments of a glob of fragments count for each language in its targets, and a file of generated counts as an implementation, in the language of the file, of the IDs of items of its line. When coverage has languageNames, a child test of a test that runs once for each language counts for the language one of whose names (one name or a list) is a run of the words of its name, and a language whose child did not run or failed is not passed.

### Acceptance Criteria

- **COVER-6-01**: The test "3. targets, generated files and languageNames" of test/core/ssot-coverage.test.ts passes. [test]

---

## COVER-7: The languages in the parentheses of @verifies of a test tell the languages that it counts for

**Derived from**: requirement | **Area**: COVER

A test with `@verifies(<language>) <ID>` counts for that ID in the languages in the parentheses, and not in the language of its file. The languages of two annotations of one ID are put together. Parentheses that name no language, and parentheses after white space or after `@implements`, fail as a word that is no ID.

### Acceptance Criteria

- **COVER-7-01**: The tests "the language of @verifies" of test/core/fragments/index.test.ts and "counts a test of a TypeScript file marked @verifies(go) for Go", "counts it for the language of the mark and not for the language of its file" and "fails a mark whose parentheses name no language" of test/core/ssot-coverage.test.ts pass. [test]

---

## COVER-8: The numbers of the coverage are given by language, as the number met, the number of all and the unmet IDs

**Derived from**: requirement | **Area**: COVER

The first line of the summary of check (the one after the line of TRACE-10 when requireRequirementTrace is relaxed) has the mode of the coverage. Design items, decisions and requirements are given by language as `<number met>/<number of all>` with the unmet IDs, and the acceptance criteria verified by test in the same form, and one line says that nothing is counted by database (dialects). A kind that has a binding and selects no Instance fails, and a kind without a binding is given as `none (no instances)`. The number met leaves out the items that are verified otherwise than by a test (COVER-11), and the IDs of those whose implementations are complete are listed as "verified without a test", apart from the unmet IDs.

### Acceptance Criteria

- **COVER-8-01**: In "passes the well-formed project in the mode markers, the mode the first line of the summary", "passes a kind that no binding of ssot.config.yaml binds, as none (no instances)" and "negative control: fails a kind whose binding is there and selects no Instance" of test/core/ssot-coverage.test.ts, the first line of the summary has the mode, a kind without a binding is none, and a kind with a binding that selects nothing fails. [test]

---

## COVER-11: An item whose acceptance criteria are all verified otherwise than by a test is asked for no test

**Derived from**: requirement | **Area**: COVER

A requirement, a design item or a decision with one or more acceptance criteria whose verificationMethod are all review, demo, inspection or analysis is asked for no test in either mode of coverage, markers or results, and only for an implementation. An item without an acceptance criterion, and one with one or more criteria whose verificationMethod is test, missing or not in the list, is asked for a test. An item that applies to file and doc only and has no criterion with verificationMethod test is asked for no test either. When no item is asked for a test, it is no failure that there is no test fragment at all, nor that there is no acceptance criterion with verificationMethod test. This is judged in one place, which all failures and counts of the items and of the acceptance criteria (criteria of coverage) use.

### Acceptance Criteria

- **COVER-11-01**: Of "13. the items verified otherwise than by a test, and the records of their verification" of test/core/ssot-coverage.test.ts, in "does not ask for a test of a design item whose only acceptance criterion is verified by %s" the items of the four methods do not fail in either mode, in "still asks for its implementation" and "negative control: asks for a test, as before, of a design item that %s" the implementation, and a test of an item such as one without a criterion, are asked for, in "takes a requirement and a decision the same way" requirements and decisions are the same, and in "asks a project whose design items are all of documents for no test fragment" and "asks a project whose items ask for no test for no acceptance criterion verified by test, in the default setting of criteria" a project of design items of documents only does not fail for having no test fragment and no acceptance criterion with test, and fails when an item is asked for a test. [test]

---

## COVER-12: The records of a verification otherwise than by a test are checked, and the numbers of each way are given without adding them up

**Derived from**: requirement | **Area**: COVER

evidence of an acceptance criterion (it may be left out; a list of paths of files of the repository and of IDs of other items of the SSOT) is the record of its verification otherwise than by a test. A path that git does not track, an ID that no item has, and the ID of the item of the criterion itself or of one of its acceptance criteria fail with the ID of the acceptance criterion, and are no record. evidence of a criterion with verificationMethod test does not change how it is counted. For design items, decisions, requirements and acceptance criteria each, the summary of check has the number verified by a test, the number and the IDs of those verified otherwise with a record, and the number and the IDs of those not yet verified (those without a test and those without a record apart), and does not add them up. When mode is results, the number verified by a test is that of those with a passed result, with their IDs, and those not yet verified are told apart into those with a failed or skipped result, those with an annotation of a test and no result that ties to it, and those without a test. Each item counts once, and when the languages differ, it is the first of failed or skipped, no test and no result that holds. An item has a record when all of its acceptance criteria have one. The lack of a record does not fail. An item with a test that names it directly counts as verified by a test, and when the result of that test failed or was skipped, it counts as failed or skipped also when it has a record (check fails by COVER-5).

### Acceptance Criteria

- **COVER-12-01**: In "counts apart the items verified by a test, otherwise with a record, and not yet, and the acceptance criteria the same way" and "counts such an item as verified by a test when a test names it, and not by the tests of what satisfies it" of test/core/ssot-coverage.test.ts, the three numbers are given apart, in "in the mode results, counts apart the items with a passed result, a failed or skipped one, a test and no result, and no test" the parts of results are given apart, and in "fails for %s in evidence, which is no record, whatever the method" and "fails for %s in the evidence of a criterion, which is no record of it" a file that is not there or not tracked, an ID that no item has and the ID of the item itself fail. [test]
- **COVER-12-02**: In "passes the evidence of an acceptance criterion: paths and IDs" and "negative control: evidence with %s" of test/ssot/standard-contracts.test.ts, the Contract accepts a list of paths and IDs, and a value that is no list and an empty string are violations. [test]

---

## COVER-13: The number and the ratio of the requirements that have code and of those that have a test are given

**Derived from**: requirement | **Area**: COVER

The summary of check has one line with the number and the ratio of the requirements that have code, and of those that have a test, out of all requirements. A requirement whose acceptance criteria are all verified otherwise than by a test counts as one with a test only when a test names it or one of its acceptance criteria directly, and else it does not count and their number is given apart. A ratio is cut off to 0.1%. It is 100% only when it is all of them and 0% only when it is none, and what would be cut off to 0% is given as less than 0.1%. Without a requirement no ratio is given.

### Acceptance Criteria

- **COVER-13-01**: In "16. the ratios of the requirements" of test/core/ssot-coverage.test.ts, the numbers and the ratios are given, the requirements verified otherwise than by a test are not in the ratio of the tests, 999 of 1000 are not 100%, 1 of 3000 is not 0%, and nothing is divided when there is no requirement. [test]

---

## COVER-14: The test results of another commit, and results of which it is not known what they are of, are taken as no result

**Derived from**: requirement | **Area**: COVER

When a line of results (of the form `{ file, tests }`) has testedCommit, the results of that line are read only when the file at that path (one line with the full hash of the commit, which the job of the tests writes beside the results) is the same as HEAD and the working tree has no change that is not committed (a changed file, a staged file, or a new file that git does not ignore; the result files of results and the files beside them aside). When it has testedArtifact (`{ sha256, file }`), they are read only when the sha256 of the artifact at the path file is that of the one line of the file at the path sha256 (the form of the output of sha256sum is accepted too), and the commit and the working tree are not looked at. When they differ, when the file beside the results is missing or holds no hash, and when the artifact cannot be read, the result files of that line are not read and count as no result, and check fails once for each line with the reason. The failures in the old results are not reported, as they may be fixed by now, but the failure of the line makes check fail, so it does not look like a success. Whether the file beside the results tells the truth and whether the artifact was built from the current sources is the responsibility of the job that makes the results, and check does not compare them. The changes are seen whatever the git settings of the user and of the repository are (the changes and the other commit of a submodule are seen, and a setting that hides new files and the answer of a tool that watches files are not used). A change of a file that a person marked so that git does not look at it (--assume-unchanged and --skip-worktree of update-index; the files outside a sparse checkout included), and a change of a permission on a file system that cannot hold the permission to run (core.fileMode is false), are not seen, as git does not report them. How a line without either field and a line that is a string are read does not change. The properties of JUnit XML are not read.

### Acceptance Criteria

- **COVER-14-01**: In "of a commit" of test/core/ssot-result-target.test.ts, only the results of HEAD in a working tree without changes count, and the results of another commit, results without a file beside them, results whose file beside them holds no hash, and results with changes that are not committed make one failure with the reason and do not count. [test]
- **COVER-14-02**: In "of an artifact" of test/core/ssot-result-target.test.ts, only the results of the artifact with the same sha256 count, whatever the commit and the working tree are. [test]
- **COVER-14-03**: In "fails by the entry, and lists no failure of the old results" of test/core/ssot-result-target.test.ts, check fails without the failures of the old results, and in "reads the results as before without the fields" the results of a line without the fields count as before. [test]

---

## COVER-15: A setting makes the record of an acceptance criterion verified otherwise than by a test required, and a criterion may have several methods

**Derived from**: requirement | **Area**: COVER

When evidence of coverage is error, check fails for an acceptance criterion verified otherwise than by a test (inspection, analysis, review or demo) without a record (evidence), with the ID of the criterion and the methods that lack one. Without the setting and with count, it is only counted, as before. It is another value than criteria, the one of the coverage by tests (criteria is error by default, so following the same value would add failures to a config that sets nothing). An acceptance criterion may have several methods in verificationMethods, in place of verificationMethod and evidence. all asks for each of those listed and any for one of them, and each method has its record in evidence. A test in all asks for a test, and each other method for its own record. When any has test, either a test or the record of another method is asked for, and with neither it is a criterion without a test, which follows the value of criteria. A record that stands in for a test has to be there when it is checked, and not only be written (also without the field coverage). The files and the IDs of the records are checked in the same way (COVER-12) whatever the form is. A criterion with verificationMethods and also verificationMethod or evidence is an error of the type.

### Acceptance Criteria

- **COVER-15-01**: In "the records that coverage.evidence asks for" of test/core/ssot-verification-ways.test.ts, for each of the four methods, a criterion without a record fails only when evidence is error, and a criterion with a record and one verified by test do not fail. [test]
- **COVER-15-02**: In "a criterion of several methods" of test/core/ssot-verification-ways.test.ts, all fails when one is lacking, and one is enough for any. [test]
- **COVER-15-03**: In "passes an acceptance criterion of several methods, all of them or one, each with the evidence of its own" and "negative control: several methods with %s" of test/ssot/standard-contracts.test.ts, only the forms of all and any match the type. [test]

---

## COVER-9: The implementations and the tests of a requirement are counted through the design items that satisfy it

**Derived from**: requirement | **Area**: COVER

When the field ssot is there, the summary of the requirements of check (the numbers of those with an implementation and with a test) counts as implementations and tests of a requirement, besides the annotations that name it directly, the fragments that name a design item or a decision that satisfies it by `@implements` or `@verifies`, and the annotations of a source annotation, with or without the field fragments. As in the coverage, the implementations are not only fragments, but also the files of files, the documents of docs and the generated files of generated. A requirement without an implementation and one without a test fail with the ID of the requirement. A requirement verified otherwise than by a test (COVER-11), and one that only design items of file and doc satisfy and that has no acceptance criterion verified by test, are asked for no test. When the field results is there too, whatever mode of coverage is and also without the field coverage, the result of the tests of a requirement (none, or failed or skipped) is told by the results that tie to the test fragments (COVER-5), through the tests that name the requirement, its acceptance criteria, or the design items and decisions that satisfy it, and the IDs in the titles of the results are not used. That it cannot be told of which test a result is, such as when one title matches two tests, fails whatever the mode is. A requirement that has a test and no result that ties to it fails. A failed or skipped result is reported as the failure of the test (COVER-5). When the field coverage is there and a failure of the coverage reports the same lack of the same requirement, it is not reported on the side of the requirements. In a config without fragments, the IDs in the titles of the results decide (TRACE-22).

### Acceptance Criteria

- **COVER-9-02**: The test "14. the results of each requirement, by the tests that they tie to" of test/core/ssot-coverage.test.ts passes. [test]
- **COVER-9-01**: In "3. the requirements implemented and tested through the design items" of test/core/ssot-annotations-settings.test.ts, only a requirement that no design item satisfies fails in a config with fragments, and in a config without fragments every requirement without an annotation that names it or a design item that satisfies it fails. [test]

---

## VALUE-1: Two items with different values of one property of one subject in ranges that overlap fail

**Derived from**: requirement | **Area**: VALUE

When values of ssot is true, check fails, with both IDs, files and ranges, when two entries of values of the design items and decisions have the same subject and property, their language and dialect overlap (a field that is left out overlaps with every language or database) and their value differs. It fails too when it saw no value.

### Acceptance Criteria

- **VALUE-1-01**: In "1. values" of test/core/ssot-values-docs.test.ts, values that agree in ranges that overlap pass, values that differ there fail with both IDs and files, values of other languages or databases do not fail, no value at all fails, and nothing is compared in a config without values. [test]

---

## VALUE-2: The name of an error that a design item has is asked for in the fragments that implement it

**Derived from**: requirement | **Area**: VALUE

When values of ssot is true, check fails, with the name of the error and the ID of the item, when a value of the property error (the name of an error) in values of a design item or a decision is written in the text of none of the fragments that name the item by `@implements`. The name is looked for as it is written, and its meaning is not read.

### Acceptance Criteria

- **VALUE-2-01**: In "fails for the name of an error that no fragment naming the item holds" and "fails for the name of an error that only a fragment of another item holds" of test/core/ssot-values-docs.test.ts, the name of an error that is not in a fragment that implements the item fails. [test]

---

## DOCS-1: The text of an item of the SSOT is embedded in a document by the embedoc renderer ssot_text

**Derived from**: requirement | **Area**: DOCS

The embedoc renderer ssot_text writes, into the marker `<!--@embedoc:ssot_text id="<ID>" field="<field>"-->`, the text of the field of the Instance with that ID of the SSOT of root (by default the working directory). Without field, it writes text of an explanation and statement of any other item. In one build, the Instances of one root are read once.

### Acceptance Criteria

- **DOCS-1-01**: The tests "ssot_text writes a text field of an Instance" and "does not depend on embedoc at run time" of test/embedoc/ssot-text.test.ts pass. [test]

---

## DOCS-2: A ssot_text marker that does not match the SSOT makes the build of embedoc fail

**Derived from**: requirement | **Area**: DOCS

When a ssot_text marker has no id, when no Instance has its ID, and when the named field is missing or no string, the build of embedoc fails with the document of the marker.

### Acceptance Criteria

- **DOCS-2-01**: The test "ssot_text fails the build of embedoc" of test/embedoc/ssot-text.test.ts passes. [test]

---

## DOCS-3: Text outside the embedoc markers fails

**Derived from**: requirement | **Area**: DOCS

In a document of the globs of docs of ssot, check fails, with the document, the line and the text, for each line outside the marker blocks of embedoc that is no heading, no blank line, no marker and no implementation mark (DOCS-8). It fails too when the globs of docs select no document.

### Acceptance Criteria

- **DOCS-3-01**: In "2. documents" of test/core/ssot-values-docs.test.ts, a document of headings, blank lines and marker blocks only passes, a line outside the markers fails with the document and the line, a glob that selects no document fails, and no document is read in a config without docs. [test]

---

## DOCS-4: Documents that machines read and generated documents are left out of the check of the text outside the markers

**Derived from**: requirement | **Area**: DOCS

The check of docs does not read the documents that a glob that begins with `!` selects, nor those of the globs of generated, and does not count the front matter at the head of a document as text outside the markers (with CRLF line endings too).

### Acceptance Criteria

- **DOCS-4-01**: The tests "takes the documents of a pattern of ! out of the check, and reads them without the pattern", "does not read a generated document, and reads the same document when generated does not hold it" and "passes over the front matter of a document with CRLF line endings, and fails for the line after it" of test/core/ssot-values-docs.test.ts pass. [test]

---

## DOCS-5: The embedding markers are read by the same rules as in embedoc

**Derived from**: requirement | **Area**: DOCS

The marker blocks are read by the same rules as embedoc reads them. Only markers after the front matter are read, a marker in a code block is none, a start marker without an end marker starts no block, and blocks do not nest (the first end marker after the start closes one). The form of the comment of a marker is comment_style (html by default) of the first target of embedoc.config.yaml that matches the document, and an unknown comment_style fails.

### Acceptance Criteria

- **DOCS-5-01**: The tests of test/core/docs-check.test.ts, and the tests "reads the markers in the comment style of the target of embedoc.config.yaml" and "fails for an unknown comment style of embedoc.config.yaml" of test/core/ssot-values-docs.test.ts, pass. [test]

---

## REVIEW-1214: The review context ssot-trace gives the item, and the text of the fragments and the tests tied to it

**Derived from**: requirement | **Area**: REVIEW

The context ssot-trace of speckeeper review gives each target item (an Instance of the SSOT) in YAML, with the fragments that name its ID by `@implements` and the tests that name its ID or one of its acceptance criteria by `@verifies`, each with the path of its file, the name of the fragment (and, when the file has several fragments of that name, which one it is) and its text, and gives no fragment of another item. Line numbers are not given.

### Acceptance Criteria

- **REVIEW-1214-01**: The tests "holds the item, its fragment and its test with their files, names and texts, and not the fragment of another item", "tells two fragments of one name in a file by their order among the fragments of the item" and "reads the registry of the specs of the config without ssot, with no fragment" of test/review/ssot-trace-context.test.ts pass. [test]

---

## REVIEW-1215: A record of a review with ssot-trace is stale when the text of the item, a fragment or a test changes

**Derived from**: requirement | **Area**: REVIEW

The context ssot-trace has the text of the fragments and the tests in the packet, so when the text of the target item, of a fragment that implements it or of a test that verifies it changes, the record of the review fails as stale in the gate of review (REVIEW-001). When the item changed, it names the item, and when a fragment or a test changed, it names the file and the name of that fragment or test, and the item and the requirement that it is tied to. A record is not stale when only a fragment of another item changed, or when only the places of the fragments moved.

### Acceptance Criteria

- **REVIEW-1215-01**: The tests "takes the record as fresh while nothing changed, and while only a fragment of another item changed", "takes the record as stale after a change of the text of the fragment of the item", "takes the record as stale after a change of the text of the test of the item", "takes the record as stale after a change of the item, naming the item as the changed input", "names the block of code or test that changed and the requirement that its item satisfies", "takes the record as fresh after a line is added before the fragments and the tests" and "takes the record as fresh after the fragment of another item before it has more lines" of test/review/ssot-trace-context.test.ts, and the tests "names the side that changed, after a change of %s only" of test/review/fingerprints.test.ts, pass. [test]

---

## SCOPE-005: Traceability and verification at the level of DO-178C and LOBSTER claim no conformance to a standard

**Derived from**: requirement | **Area**: SCOPE

The traceability and the verification at the level of DO-178C and LOBSTER of NFR-001 are done under the constraint CR-003, and claim no conformance to a standard. What speckeeper can do goes as far as checking traceability and coverage, and recording it.

### Rationale

Proposed (unconfirmed). This version does not meet the level of NFR-001 yet

### Acceptance Criteria

- **SCOPE-005-01**: In "SCOPE-005 names the standard and the tool of NFR-001 in no message, no command and no page of the user" of test/design/repo-invariants.test.ts, the files of src/, templates/, contracts/ and ssot/standard/, and cli-contract.yaml, README.md and the reference of the CLI, do not have the names of the standard and the tool that NFR-001 lists. [test]

---

## REVIEW-1216: A change of the requirement and a change of the code are settled apart

**Derived from**: requirement | **Area**: REVIEW

A mismatch between a requirement and the code is settled by an audit of the current content. The reason and the basis of a change of the requirement are written apart from it (CONFORM-1), and they settle the change of the requirement only. A mismatch from a change on the side of the code is not settled by updating the text of the requirement, as an audit is asked for as long as nobody approved the current code.

### Acceptance Criteria

- **REVIEW-1216-01**: The test "is told from a change of the code and of the design, and settles neither" of test/review/evidence-packets.test.ts passes. [test]

---

## TYPE-10: Items declared to exclude each other that are in force at the same time fail

**Derived from**: requirement | **Area**: TYPE

A requirement, a design item and a decision may list in excludesTargets the IDs of items of the same kind that cannot hold at the same time (it is enough to write it on one side). check fails, once for each pair, with both IDs, their files and the range that overlaps, when both are in force at the same time. An item is in force when it is in the SSOT, but an unconfirmed requirement (confirmation is unconfirmed) is a proposal and is not. Design items and decisions are in force at the same time when both the languages and the databases (dialects; a field that is left out is all of them) of appliesTo overlap. ssot-contracts validate fails for an ID that does not exist and for an item of another kind. It is not added to the relation types (the directions of impact that impact follows).

### Rationale

None of the current relation types (implements, satisfies and the others) and relationNotes (notes in words) expresses an exclusion. Design items and decisions do not have those relation fields at all. Only one field is added, and the current confirmation and appliesTo decide whether an item is in force

### Acceptance Criteria

- **TYPE-10-01**: In test/core/ssot-exclusions.test.ts, a pair of confirmed requirements, and pairs of design items and of decisions whose languages and databases overlap, make one failure whichever side has it, and a pair with an unconfirmed requirement and a pair that does not overlap do not fail. [test]
- **TYPE-10-02**: In test/ssot/standard-contracts.test.ts, an exclusion of an ID that does not exist and one of another kind fail by the relation. [test]

---

## VALUE-3: A contradiction between the code and the SSOT includes a value or an error name of an item that the code does not agree with

**Derived from**: requirement | **Area**: VALUE

A contradiction between the source code and the SSOT includes that a value or an error name of an item does not agree with the code tied to the item. VALUE-2 checks the names of errors. A value is checked only when values of ssot is true and its entry of values has inCode true. For each language of the value (without one, the languages of the item, limited to those in which the item has code; file and doc aside), one of the tokens (comments aside) of the fragments that name the item by `@implements` has to be a literal of the same value (a number of the same value in any form [hexadecimal, digit separators, type suffixes], and not the first parts of a version such as 1.5.2, a boolean as its word, and a string that is not a part of a longer word, also inside a string token). Without one, check fails with the ID of the item, the value and the language. The files of files and the documents have no tokens that tell a value from a comment, so inCode of a value that is only of file or doc fails as a mistake of the entry (VALUES-005). A value that the code computes, one that it reads from a config, and a literal in a fragment of another item cannot be told by the tokens, so inCode is not written for them. When a fragment has another literal of the same value, the mismatch is not found.

### Rationale

If every value needed a token, correct code that computes a value or uses a literal of another fragment would fail. It applies only to the values that their author says the code has as a literal

### Acceptance Criteria

- **VALUE-3-01**: In test/core/ssot-code-values.test.ts, a change of the value in the SSOT alone and one of the value in the code of one language alone fail with the value and the language, a value in a comment does not count, inCode of a value of file or doc only fails, and a value without inCode, a computed value and a language without code do not fail. [test]
- **VALUE-3-02**: In "finds %j as a literal of its value" of test/core/ssot-code-values.test.ts, only the tokens of the same value are found for each form of numbers, strings and booleans. [test]

---

## ROLE-1: The means to assign roles to agents has the form of the request and the form of handing over the result for each role

**Derived from**: requirement | **Area**: ROLE

The means to assign roles to agents and run them has, for each role, the form of its request and the form of handing over its result.

### Rationale

Proposed (unconfirmed). This version has no implementation



---

## ROLE-2: Roles, and the pairs of roles that one must not hold together, are Instances of the standard type speckeeper.role

**Derived from**: requirement | **Area**: ROLE

A role is one Instance of the standard type speckeeper.role, with its name, its description, who holds it (heldBy, agent, or human for people only), the roles that one must not hold with it (separatedFrom), and the kind of signature that it makes on the evidence of the verification (signsAs, author for who made it or audit for who audited it).

The user decides which roles there are and which pairs are kept apart. Neither the type nor the code has a default role or a default pair. It is enough to write a pair on one side.

### Acceptance Criteria

- **ROLE-2-01**: The test "takes the roles of the example, with those that one must not hold together and the one of people only" of test/review/roles.test.ts passes. [test]
- **ROLE-2-02**: The tests of test/review/roles.test.ts whose names begin with "negative control" pass. [test]

---

## ROLE-3: check compares the fingerprints of the keys of the checked signatures with the declared roles

**Derived from**: requirement | **Area**: ROLE

When there is one or more Instances of a role, check compares the checked signatures of the evidence of the current subject of each requirement with the roles. A requirement fails when one key signed its evidence as two roles that one must not hold together (PROOF-012), and when it lacks the signature of a role with signsAs, with the roles that are lacking (PROOF-013). When one or more roles sign, the signature of the author is asked for also when no role makes it. When several roles make the same kind of signature, one signature of that kind is enough. A requirement without an audit that counts already fails for that (CONFORM-1), so the lacking roles are not reported. It fails too when a role signs and the config has no `ssot.verification`, so that no evidence is read (PROOF-014). At the level recorded (CONFORM-2), the config has chosen to ask for no signature, so the roles are not compared with the signatures, and the summary says so.

Who is who is told by the fingerprint of the key alone. Another name, agent, model or adapter is no sign of another one. A pair of roles that make the same kind of signature is checked only when the signature has the ID of the role (roleId of EVIDENCE-1). A signature with the ID of a role counts for that role only. A pair of which one does not sign, and a pair of the same kind with a signature without the ID of a role, cannot be checked from the evidence, so the summary gives their number and names. A key does not tell a person from an agent, so of the roles that only people hold just the number is given.

### Acceptance Criteria

- **ROLE-3-01**: The tests "fails for one key that signed as two roles to be held apart, written on %s", "fails for the key that holds both, whoever else signed" and "passes two keys, one key as two roles that may be one, and one key on the evidence of two requirements" of test/review/roles.test.ts pass. [test]
- **ROLE-3-02**: The tests "fails for a requirement without the signature of a role, and names the roles", "tells two roles of one kind of signature by the roles that the signatures name, and a role of another kind by its name when there is one", "asks no signature of a requirement without an audit that counts, which fails for that, and none at the level recorded", "takes the signatures of the evidence of what the requirement is now, whatever it rests on, and none of an earlier state" and "fails when the roles sign and no evidence is read" of test/review/roles.test.ts pass. [test]
- **ROLE-3-03**: The tests "says how many pairs the keys tell, and which they do not" and "says nothing without a role" of test/review/roles.test.ts pass. [test]

---

## ROLE-4: The judgment and the check of the roles take checked signatures only

**Derived from**: requirement | **Area**: ROLE

The judgment of a requirement (CONFORM-1) and the check of the roles take only the type of the checked signatures (CheckedSignature), and the signature written in an evidence file (the role and the fingerprint of the key) cannot be passed to them. Only one place (src/review/signatures.ts) makes a value of this type. What a file says is a statement of who wrote it, so it does not count as the signature of a role. Until signatures can be checked, both run with no checked signature, so at the levels signed and audited every requirement fails, also when signatures are written in its evidence.

### Acceptance Criteria

- **ROLE-4-01**: The tests "fails for the signatures that are only written in the evidence" and "says nothing of the roles to a project without one" of test/review/roles.test.ts pass. [test]

---

## DOCS-6: The reference of the API is generated from the types and the comments, and embedded

**Derived from**: requirement | **Area**: DOCS

The reference of the API in the documents that people read (README included) is generated from the types and the comments of the source, and written into the documents by embedoc. No reference of the API written by hand is in the documents.

### Rationale

Proposed (awaiting an answer of the owner)

### Acceptance Criteria

- **DOCS-6-01**: In "the API of a module from its types and comments" of test/docs/embeds.test.ts, the table has the names, the types and the comments of the fields of an interface, and the exported values of a module with the first sentence of their comments, and a marker that names a type without a declaration makes the build fail. [test]

---

## DOCS-7: The code in the documents is embedded from regions of the test files and the source

**Derived from**: requirement | **Area**: DOCS

The code in the documents that people read (README included) is the region from `#region <name>` to `#endregion` of a test file (for an example) or of a source file (for a definition), embedded by the embedoc renderer test_example (testExample of `src/embedoc/index.ts`). The common indentation of the lines of the region is taken out, and they are a code block of the language of the file. The build of embedoc fails when the region is missing, is not closed or is declared twice, and when the file is missing.

### Rationale

Proposed (awaiting an answer of the owner)

### Acceptance Criteria

- **DOCS-7-01**: The tests of test/docs/readme.test.ts pass (every example of README is a region of a file that the tests run). [test]

---

## TRACE-18: The helpers of a test file are tied to the IDs that the tests of the same file verify

**Derived from**: requirement | **Area**: TRACE

A fragment of a test file (a file of the globs of tests of fragments and of testSupport) that is no test unit (a helper of the tests) is tied to the IDs that the tests of the file name by `@verifies` (in a file of testSupport, to the IDs of items of its line), and needs no annotation of its own. check fails, with the name of the helper, the file and the line, for the helpers of a file of tests without a single test with `@verifies`. A file in the globs of both tests of fragments and testSupport is a file of testSupport, and its helpers are tied to the IDs of items of that line. Its tests need `@verifies` as other tests do, and targets of the glob of tests applies as it is. The counts of the line (files and fragments) include the file too. A file of testSupport that is of no fragment language (such as .sql) is one helper as a whole, tied to the IDs of items of its line.

### Acceptance Criteria

- **TRACE-18-01**: In "1d. the helpers of a test file belong to the IDs that its tests verify, the same in each language" of test/core/ssot-fragments-check.test.ts, the helpers of a test file of each language are tied to the IDs of its tests, and the helpers of a file without a test that names an ID fail. [test]
- **TRACE-18-02**: The test "the files of testSupport that the globs of tests select too" of test/core/ssot-fragments-check.test.ts passes. [test]

---

## TRACE-19: @implements of an implementation fragment may name design items, decisions and requirements

**Derived from**: requirement | **Area**: TRACE

`@implements` of an implementation fragment may name design items, decisions and requirements. A fragment that names a requirement directly counts as reaching that requirement. check fails, with the ID, the kind, the file and the line, when it names another kind, such as an explanation, an external item or an acceptance criterion.

### Acceptance Criteria

- **TRACE-19-01**: In "passes for @implements of a requirement, and counts the fragment as reaching it (before the change it failed)" of test/core/ssot-fragments-check.test.ts, an @implements that names a requirement passes, and counts among the fragments that reach a requirement. [test]

---

## TYPE-11: A field that a type does not declare fails

**Derived from**: requirement | **Area**: TYPE

For the types of the elements (requirements, use cases, terms and others), design items, decisions, explanations and external items, ssot-contracts validate fails for a field that the schema does not declare (additionalProperties is false; a field that a Contract of the user adds in a child type is declared).

### Acceptance Criteria

- **TYPE-11-01**: In "a field that the Contract of an item does not declare" of test/ssot/standard-contracts.test.ts, a misspelled field of a requirement, a term, a use case, a design item, a decision, an explanation and an external item fails, and a field that a Contract of the user adds passes. [test]

---

## COVER-10: A setting chooses whether the coverage of the acceptance criteria fails or is only counted

**Derived from**: requirement | **Area**: COVER

When criteria of coverage is error (the default), check fails for an acceptance criterion without a test, and when it is count, they are only counted. With either, the line of each kind counts, with their IDs, the items that are covered and have an acceptance criterion without a test. count does not take away the failures of the coverage of the items.

### Acceptance Criteria

- **COVER-10-01**: In "8. the acceptance criteria, a check apart from the items" of test/core/ssot-coverage.test.ts, an acceptance criterion without a test fails by default, is only counted when criteria is count, and the failure of an item stays with count too. [test]

---

## DOCS-8: An implementation mark in a document is read as the ID that the document implements

**Derived from**: requirement | **Area**: DOCS

In a document of docs of ssot, a line outside the marker blocks that is one comment with `@implements` and IDs only (an implementation mark, `<!-- @implements <ID> -->`) is read as the IDs that the document implements, and counts with the ids of the ssot_text markers as an implementation in the coverage of the language doc. An implementation mark is no text outside the markers, and check fails for one that names an ID that the SSOT does not have.

### Acceptance Criteria

- **DOCS-8-01**: The tests "does not count an implementation mark (<!-- @implements <ID> -->) as text, the same line that the coverage of doc reads" and "fails for an implementation mark that names an ID that the SSOT does not have, as for any annotation" of test/core/ssot-values-docs.test.ts pass. [test]

---

## CONFIG-1: An unknown field in the config, and a value of another form in the settings of the checks, fail

**Derived from**: requirement | **Area**: CONFIG

Every command that reads the speckeeper config (YAML, JSON, TypeScript or JavaScript) fails for a field that is not known, at the top of the config and in `ssot`, `sources`, `coverage`, `lint` and `review`, and for a value of another form than its field takes in these five. So does a source whose `type` is no built-in one and that has no `scanner`. The failure gives the place of each mistake (such as `ssot.fragments[0]`), the name of the field and the right name, or the names of all the fields there when none is near to it. It has no value of the config, which may be secret, only the kind of the value or what can be written. Fields of your own at the top of the config fail too, and a field that had no effect and was removed is told to be deleted. The code in the config (the models, the specs, the scanners, and the context providers and outputs of a review) is not looked into. Every field that can be written has an effect, but for two: `projectName` and `version`, which `speckeeper init` writes, are labels for the reader, and no check uses them. One mistake is not found: a `speckeeper.config.js` that exports nothing, in a package without `"type": "module"`, is the same as an empty config, so make sure that it has `export default`.

### Acceptance Criteria

- **CONFIG-1-01**: The tests "the form of the settings ssot" of test/core/ssot-annotations-settings.test.ts and those of test/utils/config-fields.test.ts pass. In the latter, every command that reads the config fails for its mistakes, each kind of mistake is found, no value of the config is written, and the code in the config is not looked into. [test]

---

## CHECK-606: A source annotation reads spec IDs from the annotations in comments

**Derived from**: record | **Area**: CHECK

A source `annotation` reads the spec IDs after `@verifies`, `@implements` and `@traces`, in a comment of any form (`//`, `#`, `--`, `/* */` or `<!-- -->`), as a list separated by white space or commas, with the file and the line. An ID is read whole (`FR-1.2` is not `FR-1`), and a word with a `.` that is no spec ID ends the list. When the source has contentPatterns, they are used in place of the default forms, and the files of exclude are not read.

### Acceptance Criteria

- **CHECK-606-01**: The tests of test/unit/annotation-checker.test.ts pass. [test]

---

## CHECK-607: check --coverage passes or fails by the coverage that follows the relations and by the threshold

**Derived from**: record | **Area**: CHECK

`check --coverage` takes a spec that is in a source as covered directly, and counts as covered too, step by step, a spec when all specs that point to it by the relations of coverage.transitiveRelations are covered. It compares this ratio, and those of coverageChecker of the models, without rounding, with coverage.threshold (80 by default), and fails when one is below it. It fails too when a type that is not in the config is named, and when targetModel of relationCoverage is neither a registered model nor a model of the specs. A registered model without a spec is 100%.

### Acceptance Criteria

- **CHECK-607-01**: The test "computeTransitiveCoverage" of test/core/dsl/checkers.test.ts passes. [test]
- **CHECK-607-02**: The tests "check --coverage fails when it measures nothing or too little" of test/cli/check-sources.test.ts, and the tests of CHECK-604 of test/cli/verification.test.ts (the comparison without rounding, targetModel, and no source), pass. [test]

---

## CHECK-608: lookupKeys of a model changes the name that is looked for in each type of source

**Derived from**: record | **Area**: CHECK

For a type of source that lookupKeys of the model has, the sources are searched for that name and not for the ID of the spec, and what is found is given to the report and to the deep validation as a match of the ID of the spec. For a type without lookupKeys, the ID is searched for. When several specs have the same name, a match counts for all of them.

### Acceptance Criteria

- **CHECK-608-01**: The tests "runGlobalScan with lookupKeyMap" of test/core/dsl/checkers.test.ts and "specs that share a lookup key" of test/cli/verification.test.ts pass. [test]

---

## CHECK-609: check gives the same judgment as in text in JSON too

**Derived from**: requirement | **Area**: CHECK

`check --format json` writes to standard output only one JSON document, in the form of the contract (components.schemas.CheckReport of cli-contract.yaml). The heading of the run and the notices go to standard error, and so does what the config of the project and the code of its models write to standard output. The failures, the warnings, the numbers and the exit code are made from the same judgment as in text, and are not counted again. A coverage of `--coverage` below the threshold is a failure that the text writes after the summary, so it is one error for each coverage (with `--strict`, one warning when there are only uncovered items), and the uncovered items are not one warning each and are all listed in coverage. The output without `--format` and that of text do not change.

Its head has the version of the tool and the commit (the commit that is checked out and the number of files with changes that are not in it, or null outside a git repository). Each failure and warning has separate fields for what found it, its severity, code, ID, field and message, and its places (the file and the line that the message names, and without one, the file and the line where its ID is written).

When the field ssot is there, it has how the coverage is counted (coverage.mode, or none without coverage), the values of coverage.criteria and coverage.evidence, the reason and the number of what reaches none when requireRequirementTrace is relaxed, the numbers and the ratios by kind and by language, and the judgment of each requirement. The ratios are not rounded (0 is only none and 100 only all; text writes them in 0.1% as in COVER-13), and are null when there is nothing to count. A kind without a binding of a Contract has `bound: false`, so that it is told from one where all of 0 are met.

There are three judgments of a requirement. met is one that has an implementation, and the test that it asks for (with results, a passed one) or, for a requirement verified otherwise than by a test, a record of every acceptance criterion, and, with coverage, has them in every language that it applies to, with a test of every acceptance criterion verified by test when criteria is error, and with every record that is asked for when evidence is error. none is one without an implementation, a test and a record. partial is what is between them.

### Acceptance Criteria

- **CHECK-609-01**: In "says what the text says, in the form of the contract" of test/cli/check-json.test.ts, for a config without ssot, one without coverage, markers, results and an unknown mode, standard output is only JSON in the form of the contract, and the lines of the failures, the numbers and the exit code are those of text. The tests "is one JSON document when the config of the project writes to stdout, whose text goes to stderr" and "says a coverage below the threshold as one error, lists every item that is not covered, and counts what the text counts" pass. [test]
- **CHECK-609-02**: The tests "gives the verdict of each requirement, with its languages and its criteria", "counts by the results in the mode results, and by the annotations without coverage", "takes a language and a criterion without a test into the verdict, and the criterion only when it fails", "gives a share that is 0 for none only and 100 for all only" and "gives the methods of a criterion with several, and takes a record that one asks for into the verdict only when its lack fails" of test/cli/check-json.test.ts pass. [test]
- **CHECK-609-03**: The test "gives the commit and the number of the files that changed after it, and null outside a repository" of test/cli/check-json.test.ts passes. [test]
- **CHECK-609-04**: The tests of test/cli/check-json.test.ts whose names begin with "gives the places of an issue as fields" pass. [test]

---

## COMMON-108: scaffold reads the Mermaid flowcharts of Markdown

**Derived from**: record | **Area**: COMMON

scaffold takes the flowcharts out of the mermaid code blocks of a Markdown file, and reads the direction, the IDs and the labels of the nodes (a node without a label where it comes first takes a later one; a label in double quotes is read with any characters, `]` and arrows included, without the quotes), the edges in one direction and in both with their labels, classDef, and the classes that are assigned. A line of class whose node ID or class name does not follow the rule of their characters is not read. `]` in a label without quotes ends the label, as in Mermaid, and when the label goes on after it, scaffold warns with the ID of the node and how to fix it. A Markdown file without a flowchart gives none.

### Acceptance Criteria

- **COMMON-108-01**: The tests of test/scaffold/mermaid-parser.test.ts pass. [test]

---

## COMMON-109: scaffold turns the label of an edge into a relation type, and warns for an edge that does not fit

**Derived from**: record | **Area**: COMMON

scaffold turns the label of an edge into a relation type, in upper or lower case, and warns and takes relatedTo when the label of an edge at a managed node is that of no type or the edge has no label. The label of an edge between nodes that are not managed is not checked. It also warns when verifiedBy does not lead to a node of a test (one whose class, ID or label says that it is a test).

### Acceptance Criteria

- **COMMON-109-01**: The tests "category helpers", "normalizeLabel" and "resolveEdges" of test/scaffold/edge-vocabulary.test.ts pass. [test]

---

## COMMON-110: scaffold takes the level of a model from the title of its subgraph

**Derived from**: record | **Area**: COMMON

scaffold takes the level of a model, L0 to L3, from the words of the title of the innermost subgraph that holds the node (in upper or lower case). When no word of the title matches, the words of the ID of the subgraph decide, and when there is no subgraph or no word of either matches, it is L0. The ID prefix of the model is the ID of the node in the same upper and lower case. A model of several nodes takes the level and the ID prefix of the first of them.

### Acceptance Criteria

- **COMMON-110-01**: The tests "subgraph level inference", "idPrefix derivation" and "inferLevelFromSubgraph" of test/scaffold/template-registry.test.ts "the level of the nodes of a subgraph (section 3 of the specification)" of test/scaffold/mermaid-parser.test.ts, and "the complete example of the specification of scaffold" of test/docs/scaffold-spec.test.ts pass. [test]

---

## COMMON-111: scaffold writes the data files of the specs in the form of --format

**Derived from**: record | **Area**: COMMON

`scaffold --format yaml` writes the data of the specs to YAML files, and an entry index.ts that reads them by loadYamlDir. The default ts writes data in TypeScript and an index.ts with imports. The definitions of the models are TypeScript with either.

### Acceptance Criteria

- **COMMON-111-01**: The tests of test/scaffold/yaml-format.test.ts pass. [test]

---

## COMMON-112: new makes one file of an element with the ID of the next number

**Derived from**: record | **Area**: COMMON

`speckeeper new <model ID>` makes the ID from the prefix of the model and the number after the highest one among the existing IDs of the same form (with as many digits as the highest ID, or 001 when there is none), and writes an element in TypeScript that compiles as it is. --name becomes the name of the element. It fails for the ID of a model that is not registered and for a file that is already there, which it does not overwrite.

### Acceptance Criteria

- **COMMON-112-01**: The tests of test/cli/new.test.ts pass. [test]

---

## COMMON-113: A combination of arguments that does not match the contract fails before the command runs

**Derived from**: record | **Area**: COMMON

For an option that is not in the contract, an extra argument, a missing required argument or option, and options that cannot be used together, the CLI ends before the command runs with the exit code of an input error of the contract (2 for a command that declares 2, and 1 for the others). The ssot commands write the error in JSON. A repeatable option takes all values written after it and all values of its repetitions, in the order in which they are written.

### Acceptance Criteria

- **COMMON-113-01**: The tests "options the contract does not declare", "invocations that leave out or combine what the contract constrains" and "several values after one repeated option" of test/cli/declared-values.test.ts pass. [test]

---

## CONFIG-2: A relative path in the config is read from the folder of the config file

**Derived from**: record | **Area**: CONFIG

The config file is looked for from the working directory upwards, and a relative path in it (designDir, docsDir, specsDir, sources and the others) is read from the folder of the file that was found. When --config names a file, and when there is no config file, it is read from the working directory. A path of the command line (--config, --output, --project-root of insights and the like) is read from the working directory, and --config of insights from --project-root.

### Acceptance Criteria

- **CONFIG-2-01**: The tests "the folder the paths of a config are relative to" of test/utils/config-loader.test.ts and "a command run in a folder below the config file" of test/cli/config-load.test.ts pass. [test]

---

## CONFIG-3: A config file that is there and cannot be read fails

**Derived from**: implementation | **Area**: CONFIG

The config is read from YAML, JSON, TypeScript or JavaScript, and the fields that it does not have take their defaults. A syntax error, an exception while it loads, an import that cannot be resolved, a content that is no object, a module that exports nothing and an unknown extension make the command fail, and are not replaced by the defaults. So does a file speckeeper.config.mjs or speckeeper.config.cjs, which is not read, when there is no config file that is.

### Acceptance Criteria

- **CONFIG-3-01**: The test "loadConfig rejects a config that exists but cannot be loaded" of test/utils/config-loader.test.ts, and the tests of test/cli/config-load.test.ts in which lint fails for a config that cannot be read, pass. [test]

---

## DEPLOYABILITY-011: The bundle of the bin runs in a folder without the optional dependencies too

**Derived from**: record | **Area**: DEPLOYABILITY

The shipped bin of `speckeeper` (dist/speckeeper.bundle.mjs) starts in a folder without the optional dependency (@aaac/runtime) too, and what calls no LLM (--version and --show-prompt) runs.

### Acceptance Criteria

- **DEPLOYABILITY-011-01**: The tests "starts without @aaac/runtime installed" and "constructs LLM prompt from isolated directory (--show-prompt)" of test/bundle/isolation.test.ts pass. [test]

---

## IMPACT-704: insights gives the relations of the specs in the JSON of ExternalInsight

**Derived from**: record | **Area**: IMPACT

`speckeeper insights` and SpeckeeperInsightProvider of `speckeeper/insight-provider` give the relations of the specs in the form of ExternalInsight, as edges with their type, the direction in which an impact goes, and the file and the line that they are based on, and as the files of the IDs of the specs. With changedFiles or artifactIds, only the edges at these are given.

### Acceptance Criteria

- **IMPACT-704-01**: The tests of test/cli/insights.test.ts and test/external/insight-provider.test.ts pass. [test]

---

## IMPACT-705: impact gives the relations of the requirements of the SSOT, and the places of the code and the tests tied to them

**Derived from**: requirement | **Area**: IMPACT

When the config has the field ssot, `speckeeper impact <ID>` follows the relations of the Instances of the SSOT too to list the impacted items, and gives the file and the line of the annotations that name the IDs of the target and the impacted items (the IDs of their acceptance criteria included), with whether each is an implementation or a test. With the settings of the roles such as ssot.fragments, it gives, from the fragments and the lines of the roles that check reads, the file and the first line of the code fragments (the files of files and generated included) and of the tests tied to the ID, and a test that names an acceptance criterion is given as a test of the item that holds it. The way from a place in the code and from the name of a test to the requirements is IMPACT-706. With `--format json`, what the config of the project and the code of its scanners write to standard output goes to standard error.

### Acceptance Criteria

- **IMPACT-705-01**: The tests "impact lists the requirements that depend on the target and where annotations name them" and "impact keeps the relations of an Instance whose ID a spec of a model also has" of test/cli/check-ssot.test.ts, and "FR-018-01 lists the code and the tests of a requirement and of its design items, with ssot.fragments only" and "lists each place once when sources read the same annotations" of test/cli/impact.test.ts, pass. [test]
- **IMPACT-705-02**: The test "is the document alone in %s, and holds the text of the project without it" of test/utils/stdout.test.ts passes for impact. [test]

---

## IMPACT-706: impact gives the requirements tied to a place in the code and to the name of a test too

**Derived from**: requirement | **Area**: IMPACT

With the settings of the roles such as ssot.fragments, `speckeeper impact` takes, besides an ID, a place in the code (`<file>:<line>`) and the name of a test. Among the fragments that check reads, it finds the innermost one with that line (a method before its class, with the lines of the comments right before it; a file of files and generated is one as a whole), or the tests of that name, and gives the IDs that it names and all requirements that it reaches through design items, decisions and acceptance criteria, with the IDs on the way. The impact from these IDs follows --depth and --direction, as it does for an ID.

An ID comes first, then a place in the code, then the name of a test. An ID comes first so that what was given before gives the same result. A test whose title is an ID is given by its place. The file may be a path relative to the current directory or the path from the root of the project that the outputs have.

The name of a test is compared first with the whole outermost title or name of the function (`Class.method` included). Without a match, the titles in the form that a runner writes (`outer title > inner title`) are looked at from the outermost, and the first match is taken, then the function of `TestX/case` of Go, and last the name without its class or module. When two or more tests have the same name, all of them are given.

When nothing matches, the exit code is 1, and it says whether there is no such file, check does not read the file, the line is in no fragment, or no test has that name. In a project without the settings of the roles, only an ID is taken.

### Acceptance Criteria

- **IMPACT-706-01**: The tests "FR-018-02 lists the requirements of the block at %s", "takes a path relative to the current directory, and the path from the root that the outputs write", "follows the relations from the items of the block, as deep and in the direction that is asked for" and "writes the block and its requirements in the text, and a label that is no ID in the diagram" of test/cli/impact-code.test.ts pass. [test]
- **IMPACT-706-02**: The tests "lists the requirements of the tests of the name %s" and "takes an ID before the name of a test, and keeps what it gives for an ID" of test/cli/impact-code.test.ts pass. [test]
- **IMPACT-706-03**: The tests "says why a target is not found" and "gives the message of an ID only, as before, in a project whose code is not read by fragments" of test/cli/impact-code.test.ts pass. [test]

---

## LINT-403: lint gives its results in the forms text, json and github

**Derived from**: record | **Area**: LINT

`lint --format json` gives the numbers and all results in one JSON document, and does not cut a large result when it writes to a pipe. `--format github` makes each result one workflow command on one line, and escapes `%`, CR and LF in the message and the ID. With `--format json`, what the config of the project and the code of its models write to standard output goes to standard error.

### Acceptance Criteria

- **LINT-403-01**: The tests "lint --format github writes one workflow command a finding" of test/cli/lint.test.ts and "writes the whole -f json report into a pipe when lint fails" of test/cli/config-load.test.ts pass. [test]
- **LINT-403-02**: The test "is the document alone in %s, and holds the text of the project without it" of test/utils/stdout.test.ts passes for lint. [test]

---

## LINT-404: It is reported when the registered models have no spec at all

**Derived from**: record | **Area**: LINT

lint and check report on stderr when none of the registered models has a spec. It is no failure and does not count as a warning, and check goes on with the check of the sources.

### Acceptance Criteria

- **LINT-404-01**: The test "a project whose registered models have no spec" of test/cli/verification.test.ts passes. [test]

---

## LLM-1105: The LLM commands end with exit code 2 for an error of the config or the input

**Derived from**: record | **Area**: LLM

The LLM commands end with exit code 2, before they call the LLM, for a config file that is not there, a config that cannot be read and an ID that no spec has.

### Acceptance Criteria

- **LLM-1105-01**: The tests "the LLM commands end a configuration error with the exit 2 the contract declares" and "rejects a spec ID no spec has with the input-error exit 2 and names it" of test/cli/llm-commands.test.ts pass. [test]

---

## LLM-1106: An LLM command whose whole input is in the prompt gives no tools

**Derived from**: record | **Area**: LLM

audit-requirements, propose-acceptance-criteria and explain-impact give the LLM no tools. Only propose-trace-links, which reads external artifacts, gives Read, Glob and Grep.

### Acceptance Criteria

- **LLM-1106-01**: The test "a task whose input is all in its prompt gets no tool" of test/cli/llm-commands.test.ts passes. [test]

---

## SSOT-1301: The design of speckeeper itself is checked by ssot-contracts

**Derived from**: requirement | **Area**: SSOT

The requirements and the design of this repository are written as Contracts and Instances in ssot/. `ssot validate` ends without an error, and `ssot generate --check` without a difference. Every Instance file has a binding, and the list of the models that the documents have is the one that the Contracts give. An error that is put into an Instance is reported as the violation that was recorded.

### Acceptance Criteria

- **SSOT-1301-01**: The tests of test/ssot/ssot-contracts.test.ts pass. [test]
- **SSOT-1301-02**: The tests of test/ssot/ssot-baseline.test.ts pass. [test]

---

## TRACE-20: A setting asks each requirement to name a use case

**Derived from**: implementation | **Area**: TRACE

When requireUsecase of ssot is true, check fails, with the ID and the file of the requirement, for a requirement that names no use case in satisfiesTargets and whose derived (the mark of a requirement that comes from no purpose) is not true either. It fails too when a requirement that names no use case and has derived true has no derivedRationale (the reason) or only white space in it. A requirement that names a use case is asked for no reason, also with derived (the purpose is its reason). The summary has the number of the requirements that name a use case, and the number and the IDs of those that name none and are derived. It fails too when there is no requirement at all. Without the setting, none of this is looked at.

### Acceptance Criteria

- **TRACE-20-01**: The test "3. use cases" of test/core/ssot-values-docs.test.ts passes. [test]
- **TRACE-20-02**: In "derived, with requireUsecase" of test/core/ssot-requirement-fields.test.ts, a derived requirement with a reason does not fail and is in the list, a requirement with neither a use case nor derived and a derived one that names no use case and has no reason fail, and a derived requirement that names a use case does not fail without a reason. [test]

---

## TRACE-21: The globs of the roles give one role to each file, and a glob that selects nothing fails

**Derived from**: requirement | **Area**: TRACE

Of the globs of the roles of ssot, check fails for a file that two roles select (a file that both sources and tests select is of tests, and one that both tests and testSupport select is of testSupport, and these do not count here), for a glob that selects no file that git tracks, and for a glob of `!` that takes no file out of its list. A glob of `!` takes a file out of the role of its list only. It fails too when there is no fragment or no test at all.

### Acceptance Criteria

- **TRACE-21-01**: The tests "fails for a file that globs of two roles select", "a file of the globs of both sources and tests is a test", "a pattern of ! takes files out of the role of its list", "fails for a glob that selects no tracked file" and "fails when the sources have no annotated fragment and no test fragment" of test/core/ssot-fragments-check.test.ts pass. [test]

---

## TRACE-22: In a config without fragments, the requirements are compared with the annotation sources and the test results

**Derived from**: requirement | **Area**: TRACE

When the field ssot is there without fragments, check ties the annotations of the annotation sources to the requirements, through the requirements and their acceptance criteria and through the design items and decisions that satisfy them and their acceptance criteria, and counts the requirements with an implementation and with a test in the same way as with fragments (COVER-9). With results, the results of the tests whose names have these IDs are compared as results of the requirement too, and a failed or skipped result, no result file that matches, and a requirement with a test and without a result fail. An annotation of an ID that no item has, and a requirement without an implementation or a test, fail too. A requirement whose acceptance criteria are all verified otherwise than by a test is asked for no test and no result, and counts as one with a test only by a test that names the requirement itself or one of its acceptance criteria. Without the field ssot, an unknown ID of an annotation does not fail.

### Acceptance Criteria

- **TRACE-22-01**: The tests of check in test/cli/check-ssot.test.ts pass. [test]
- **TRACE-22-02**: In "without fragments, by the annotations of the sources" of test/core/ssot-annotations-settings.test.ts, annotations that name a design item or a decision count as implementations and tests of the requirement, a requirement with a design item and without an annotation fails, for a requirement verified otherwise than by a test only a test that names the requirement itself counts, and the ID of a design item or a decision in the name of a result is a result of the requirement too. [test]

---

## TRACE-23: The files that are not known to be source code are counted by kind in the summary

**Derived from**: requirement | **Area**: TRACE

When ssot has the field fragments, the files that git tracks, that are in no glob of a role or of docs, and that are known neither as source code (FRAG-1) nor as a kind without declarations, are given on one line of the summary of check, with their number and the number for each extension (for a file without an extension, its name), the most first and by name when equal (such as `.json 7, .csv 2, LICENSE 1` after `Not checked (no known source type)`). They do not fail. --verbose of check lists the files too. The files of the SSOT itself are not counted, and without such a file there is no line.

### Acceptance Criteria

- **TRACE-23-01**: The test "the files that nothing tells to be source code" of test/core/ssot-fragments-check.test.ts passes. [test]

---

## TRACE-24: Each kind of failure of the checks of the SSOT has a fixed code, and a sample of each code is always found

**Derived from**: requirement | **Area**: TRACE

Each kind of failure of the checks of the SSOT in check has one code (the name of a group and a number of three digits, such as SOURCE-003). The code, its meaning and its severity are declared in one list, and a failure with a code that is not in the list and one without a code are type errors. check writes the code after the ID that the failure names and before the message. A code names the same kind of failure in every version, and the number of a kind that is gone is not used for another one. For each code there is one or more samples, a right project with one fault put into it, and every run of the tests makes sure that the failure of that code comes exactly once.

### Acceptance Criteria

- **TRACE-24-01**: In "writes the code before the message, after the ID that the failure is of" of test/core/ssot-issues.test.ts, the lines of a failure with an ID and of one without have the code after the ID and before the message. [test]
- **TRACE-24-02**: For every row of the table of samples (SAMPLES) of test/core/ssot-issues.test.ts, the failure of the code of the row comes exactly once, no other code comes but those that the row lists as unavoidable, and the exit code is 1. A project without a fault has no failure with any of the three settings that the samples use. [test]
- **TRACE-24-03**: In "has a sample for each code" of test/core/ssot-issues.test.ts, no code of the list is without a sample. [test]

---

## TRACE-25: A requirement that takes input is asked for an acceptance criterion of input that is not normal

**Derived from**: requirement | **Area**: TRACE

When acceptsInput of a requirement is true and it has no acceptance criterion whose kind is robust, check fails with the ID and the file of the requirement. No setting is needed, and a requirement without the field, and one with false, are not asked for one. Who writes the requirement decides which requirements take input, and check does not guess.

### Acceptance Criteria

- **TRACE-25-01**: In "acceptsInput" of test/core/ssot-requirement-fields.test.ts, a functional requirement, a nonfunctional requirement and a constraint without a robust criterion fail, and a requirement without the field and one with false do not. [test]

---

## TRACE-26: The pairs of requirements that have something in common and no decided relation are counted by clue

**Derived from**: requirement | **Area**: TRACE

When ssot has the field fragments, one line of the summary of check has the number of the pairs of two requirements that have something in common and whose relation is not decided, one number for each clue. There are three clues, code that reaches only the two (a fragment that is no test, or a file of files; code that reaches three or more, and tests, give too many pairs to be a clue and are not used), the same subject in values of the design items or decisions that satisfy them, and the same term in the text of their names, descriptions and acceptance criteria (the term, its English name, its abbreviation and its synonyms of speckeeper.term). A pair is decided, and is no candidate, when one of the two names the other in a relation field of any type or in excludesTargets, or has a contradiction or no relation (none) with it in relationFindings. The number of the pairs decided to have no relation is on the same line. It shows candidates of relations that were forgotten, keeps them until they are decided, and does not fail. --verbose of check lists the pairs by code and by value, with up to two of the things in common and the number of the others. A term is a weak clue, so only its number is given.

### Acceptance Criteria

- **TRACE-26-01**: In test/core/relation-candidates.test.ts, the pairs prepared for each of the three clues are in separate numbers, pairs by tests and by code that reaches three or more are in none, a pair with a relation in either direction, or with a record of a contradiction or of no relation, is no candidate any more, and check does not fail when there are pairs. [test]

---

## TRACE-28: What was read as a contradiction between the texts of two requirements is recorded, and fails until its resolution is recorded

**Derived from**: requirement | **Area**: TRACE

A requirement may have in relationFindings what a reader found when comparing its text with that of another requirement (the ID of the other, the finding, and a note of what was read). Either requirement may have it. The finding is a contradiction (contradiction) or no relation (none). While a contradiction has no record of its resolution (resolution), check fails, once for each pair, with the two IDs, their files and the note. When a pair has two or more records, all of them need a resolution. This does not depend on the state of confirmation of the requirements or on the config. Only a contradiction may have a resolution. ssot-contracts validate fails for a record with a requirement that does not exist. To find a contradiction and to judge whether a resolution is right is the work of who reads the texts, and check does not read them.

### Rationale

The current relation fields cannot express it. relatedToTargets says only that there is a relation, and relationNotes has a fixed type and a description in free words, so a machine cannot read whether it is a contradiction and whether it is resolved. excludesTargets is a declaration, after a decision, that two items cannot hold at the same time, and does not fail for an unconfirmed requirement. A contradiction and no relation are both what was found by reading two requirements, so they are in one field

### Acceptance Criteria

- **TRACE-28-01**: In test/core/ssot-contradictions.test.ts, a contradiction without a resolution makes one failure whichever requirement has it, with both requirements and the note, and is gone when the resolution is recorded. [test]
- **TRACE-28-02**: In "the findings of a reader of two requirements" of test/ssot/standard-contracts.test.ts, records of a contradiction, of a resolution and of no relation match the type, and a record with a requirement that does not exist, one without a note and a resolution of no relation fail. [test]

---

## TRACE-27: The files of Contracts and schemas count as an implementation of a design item only when they are named by their path

**Derived from**: requirement | **Area**: TRACE

The files of the SSOT itself are not counted by the globs of the roles (TRACE-11). But when a line of files of ssot has the path of a file of a Contract or a schema in the folders of contracts as it is, that file counts among the files of the line (one fragment of the language file), and is an implementation of the design items in items. A path with the characters of a glob, and a role other than files, do not count it. The files of the Instances, ssot.config.yaml and the speckeeper config do not count by their path either (an Instance is on the side of the commitments, so it is no implementation of itself).

### Acceptance Criteria

- **TRACE-27-01**: In "a Contract as the implementation of what it promises" of test/core/ssot-fragments-check.test.ts, only files of Contracts and schemas that are named by their path count among the files of the line, and a glob, another role, a file of Instances and a config file fail as a glob that selects nothing. [test]

---

## TYPE-12: Only the fields that carry the meaning of a requirement, a use case and a term are required

**Derived from**: requirement | **Area**: TYPE

Besides id and level, a use case requires only name, description, actor and mainFlow, and a term only term, definition and category, and the other fields may be left out. level may be left out with defaults of compose of the binding. An acceptance criterion of a requirement has the optional field kind (normal or robust) and verificationMethod (a list that includes analysis), and a requirement has the optional fields derived, derivedRationale and rigor. ssot-contracts validate fails for a value that is not in the list and for a required field that is missing.

### Acceptance Criteria

- **TYPE-12-01**: The tests "the optional fields of a requirement" and "a use case and a term need only their meaningful fields" of test/ssot/standard-contracts.test.ts pass. [test]

---

## LINT-405: A spec written in TypeScript is checked by the schema of its model

**Derived from**: record | **Area**: LINT

When a spec written in TypeScript does not match the schema of its model, lint gives an error of the rule schema, and does not give that spec to lintRules of the model. The data that the rules see is what was written, and not the result of the transforms of the schema. A spec of YAML and JSON is checked when it is loaded.



---

## CONFIG-4: The TypeScript of the user is read without a build before it

**Derived from**: record | **Area**: CONFIG

The commands read speckeeper.config.ts of the user, and the TypeScript of the design that it reads, as ES modules, without a build before it. Whatever the field type of package.json of the user is, `import { defineConfig } from 'speckeeper'` resolves. The hook that reads it is registered only when a command that reads modules of the user runs, and not in the ssot commands.



---

## LLM-1107: agents writes the resolved definitions of the agents

**Derived from**: record | **Area**: LLM

`speckeeper agents` writes the resolved definitions of the agents, the tasks and the handoffs that the LLM commands use to standard output, in the form of --format (yaml or json, and yaml by default).



---

## BUILD-303: The checks and the templates that the product runs are generated from the contracts in advance

**Derived from**: record | **Area**: BUILD

The common checks of lint (the Contracts of contracts/) and the templates of the files that scaffold writes (the Renderer Contracts of renderers/scaffold/) are generated by `npm run ssot:generate` into src/ssot/generated and src/scaffold/generated and shipped in the package, and no Contract is interpreted at run time. `npm run ssot:check` fails when what is generated does not match the Contracts. Only what cannot be written in a contract is in TypeScript (input, output and external commands, calls of external runtimes, recursion and repetition until nothing changes, walking a value whose type is not known before run time, regular expressions on values of the run time, work whose cost grows too much in the language of the contracts, and work for which that language has no words).

### Acceptance Criteria

- **BUILD-303-01**: npm run ssot:check ends without a difference. [demo]

---

## BUILD-304: Only files whose content changed are written, and those created, updated and unchanged are counted

**Derived from**: implementation | **Area**: BUILD

For a file that is generated, its folder is made when it is not there, and a file with the same content is not written. The result says which files were created, updated and unchanged, with their numbers.



---

## DEPLOYABILITY-012: The version number comes only from version of package.json

**Derived from**: record | **Area**: DEPLOYABILITY

--version, the version of the dependency in the package.json that init writes, and sourceVersion of insights use the value of version of package.json that the build embeds, and give the same version wherever they are placed.



---

## DEPLOYABILITY-013: An update of dependencies for a vulnerability is checked to bring in no new vulnerability

**Derived from**: implementation | **Area**: DEPLOYABILITY

The workflow that updates the dependencies compares the vulnerabilities of all lockfiles of the repository before and after the update, by the pairs of the ID of an advisory and a lockfile, fails when the update added one, and lists those that remain.



---

## PORTABILITY-004: The patterns of paths are expanded into files by one set of rules

**Derived from**: record | **Area**: PORTABILITY

A pattern of paths of the config, of a spec or of a caller (`*`, `?`, `[…]`, `**` and `{a,b}`) is expanded into files and folders by one set of rules, and the paths are returned in order with `/` as the separator. A call that reads the content (paths of sources, results of ssot, and the search for test files) leaves the folders that match out. A pattern that leaves no file is taken as a pattern without files. A name that begins with `.` matches only when the pattern begins with `.` in that name. Upper and lower case are the same on macOS and Windows. An extended glob (such as `@(…)`), `{1..3}` and an escape by `\` are errors, and are not compared as they are.

### Acceptance Criteria

- **PORTABILITY-004-01**: In "a pattern of sources that also names folders" of test/cli/check-sources.test.ts, a pattern that matches files and folders passes without the folders, and one that matches only folders fails. [test]

---

## TESTABILITY-018: The sources are checked by the rules of eslint

**Derived from**: record | **Area**: TESTABILITY

The TypeScript and the JavaScript of the sources, the tests and the config are checked by the recommended rules of eslint and typescript-eslint (`npm run lint`), without what is generated, the output of the build and the scripts.

### Acceptance Criteria

- **TESTABILITY-018-01**: npm run lint ends without a failure. [demo]

---

## DOCS-14: A document whose embedded text of the SSOT is not the current text of the SSOT fails

**Derived from**: requirement | **Area**: DOCS

When the text in a block of the renderer ssot_text in a document of docs of ssot is not the current text of the SSOT (the text that the renderer writes; DOCS-1), check fails with the document, the line and the ID of the item. It fails with the reason too when no Instance has the ID of the marker and when the field is missing or no text. The renderer and the check take the text that is to be written from one place. A difference in the kind of the line endings and in the indentation before the end marker is not looked at. A marker with a root that is not the SSOT of the config, and one with a variable of the front matter in an attribute, are not looked at. The content of other renderers is not compared (the difference after embedoc build shows it).

### Rationale

embedoc has no command that only compares, and build --dry-run runs all code of the renderers of the project. speckeeper decides the text of the renderer ssot_text, so it is enough to compare the documents and the SSOT that are already loaded

### Acceptance Criteria

- **DOCS-14-01**: In "the text of a ssot_text block beside the one of the SSOT" of test/core/ssot-values-docs.test.ts, an old text, an added text, an empty block and the text of another field fail with the document, the line and the ID, and a block with the current text does not fail in whatever form it is written. [test]

---

## DOCS-9: The generated sections of the SSOT are embedded in the documents by embedoc

**Derived from**: record | **Area**: DOCS

The embedoc renderer ssot_output writes the content of a file that ssot-contracts generate wrote (ssot/generated/) into the marker of a document as it is. The build of embedoc fails when no file is given and when the file is missing.



---

## DOCS-11: The tables of the commands are generated from the specs of the commands and embedded in the documents

**Derived from**: requirement | **Area**: DOCS

From ssot/instances/cli-command.yaml, the embedoc renderer command_table writes the usage (the command and its arguments) and the description of the commands listed in `ids` (Instances of speckeeper.cli-command), and the renderer command_exit_codes the exit codes of one command with their meanings, as tables into the marker of a document. The build of embedoc fails when no command has the ID.

### Acceptance Criteria

- **DOCS-11-01**: The test "the commands from their specifications" of test/docs/embeds.test.ts passes. [test]

---

## DOCS-12: The operations of the contract decide the order and the groups of the items of the documents, and the templates only put the text together

**Derived from**: record | **Area**: DOCS

The operations of the Contract of the whole spec (speckeeper.design) decide the order, the groups and the selection of the items of the documents that are generated from the SSOT (docs/design and ssot/generated). The templates (the Handlebars of ssot/renderers) only put the text together, such as headings, lists and the lines of tables, and hold no rule such as which item is in which section.

### Acceptance Criteria

- **DOCS-12-01**: In the test "the templates of the documents hold no rule" of test/ssot/ssot-contracts.test.ts, every line of generate of ssot.config.yaml takes the value of an operation of a Contract as its input, and the expressions of the templates only put in values and use each, if and unless, and hold no value to compare and no ID of an item. [test]

---

## DOCS-15: Keep the texts of the repository in English, with links to public repositories only

**Derived from**: record | **Area**: DOCS

Every text file that git tracks, the lockfiles aside, is in English. A file that holds Japanese text on purpose is in a list in the test, with its reason. The documents and the SSOT link on GitHub only to the public repositories in a list in the test. No file holds the path of a person's home folder.

### Acceptance Criteria

- **DOCS-15-01**: The tests of "the texts of the repository" in test/docs/readme.test.ts pass. [test]