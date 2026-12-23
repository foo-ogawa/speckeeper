# CLI Commands

| Command | Description |
|---------|-------------|
| build | Generate human-readable (docs/) and machine-readable (specs/) artifacts from TS models |
| lint | Validate TS model consistency and integrity |
| drift | Detect differences between generated docs/specs/ and committed files |
| check | Check consistency with external SSOT (OpenAPI/DDL/IaC) |
| init | Initialize a new speckeeper project with starter templates |
| new | Create a new element with auto-generated ID |
| scaffold | Generate _models/ from a mermaid flowchart definition |
| audit-requirements | Semantic requirement quality audit via LLM (verifiability, ambiguity, granularity, terminology, design-mixing) |
| propose-trace-links | Propose candidate traceability links between specs with confidence scores and rationale |
| explain-impact | Translate impact analysis JSON (from stdin) into human-readable explanation for PM/executive audiences |
| propose-acceptance-criteria | Propose testable acceptance criteria in Given/When/Then format for specified specs |
| review | Judge the declared review checks per target with an LLM and record the judgments; only targets whose record is missing or stale are judged |
| review.ingest | Record externally produced review results whose packet hash is current |
| review.rebaseline | Accept stale records as current without calling the LLM, keeping their findings and recording the reason |
| convert | Convert a TS spec data file to YAML format |
| impact | Analyze the change impact scope of a specified ID |
| insights | Export spec relation edges as ExternalInsight JSON |
| agents | Output the full resolved agent DSL as structured data |
| extract | Extract the contract specification for this CLI tool |
| ssot.resolve | Print the resolved Contract of one SSOT Contract, or the composed documents of one Instance file, as JSON |
| ssot.validate | Validate every Instance of ssot.config.yaml against its resolved Schema and all invariants |
| ssot.generate | Run the Renderer Contracts of ssot.config.yaml and write the generated files |
| ssot.impact | List the Instances affected by a change of one Instance, following Relations in reverse |
| ssot.compile-behaviors | 契約から型と検査コードを生成する |

---

## CMD-BUILD: build

Generate human-readable (docs/) and machine-readable (specs/) artifacts from TS models

### Usage

```bash
speckeeper build [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -c, --config | option | path |  | - | Path to config file |
| -o, --output | option | path |  | - | Base directory the docs/ and specs/ trees are written under (default the folder of the project) |
| -v, --verbose | option | boolean |  | false | Show detailed output |

### Examples

```bash
speckeeper build
speckeeper build --output ./dist
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Success |
| 1 | Generation error |

---

## CMD-LINT: lint

Validate TS model consistency and integrity

### Usage

```bash
speckeeper lint [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -c, --config | option | path |  | - | Path to config file |
| -p, --phase | option | enum (REQ, HLD, LLD, OPS) |  | - | Phase gate (prohibit TBD at specified phase) |
| -s, --strict | option | boolean |  | false | Strict mode (treat warnings as errors) |
| -f, --format | option | enum (text, json, github) |  | text | Output format |

### Examples

```bash
speckeeper lint
speckeeper lint --phase LLD
speckeeper lint --strict
speckeeper lint --format json
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | No issues |
| 1 | Errors found, or warnings with --strict |

---

## CMD-DRIFT: drift

Detect differences between generated docs/specs/ and committed files

### Usage

```bash
speckeeper drift [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -c, --config | option | path |  | - | Path to config file |
| -u, --update | option | boolean |  | false | Auto-update if differences exist |
| -f, --format | option | enum (text, json, diff) |  | text | Output format |
| --fail-on-drift | option | boolean |  | false | Exit with code 1 if drift is detected (for CI) |

### Examples

```bash
speckeeper drift
speckeeper drift --update
speckeeper drift --format diff
speckeeper drift --fail-on-drift
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | No differences |
| 1 | Differences found (manual edits detected) |

---

## CMD-CHECK: check

Check consistency with external SSOT (OpenAPI/DDL/IaC)

### Usage

```bash
speckeeper check [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| <type> | argument | string |  | - | Source type to scan, the type of a configured source, or all (the default) |
| -c, --config | option | path |  | - | Path to config file |
| --strict | option | boolean |  | false | Treat warnings as errors |
| -v, --verbose | option | boolean |  | false | Show detailed output |
| --coverage | option | boolean |  | false | Check if all testable acceptance criteria are covered by TestRefs |

### Examples

```bash
speckeeper check
speckeeper check openapi
speckeeper check annotation --verbose
speckeeper check --coverage
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Consistency OK |
| 1 | Consistency error, or an external SSOT file not found |

---

## CMD-INIT: init

Initialize a new speckeeper project with starter templates

### Usage

```bash
speckeeper init [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -F, --force | option | boolean |  | false | Overwrite existing files |
| --format | option | enum (ts, yaml) |  | ts | Spec data format: ts (default) or yaml |

### Examples

```bash
speckeeper init
speckeeper init --force
speckeeper init --format yaml
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Initialization successful |
| 1 | Initialization error |

---

## CMD-NEW: new

Create a new element with auto-generated ID

### Usage

```bash
speckeeper new [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| <type> | argument | string | ✓ | - | Element type to create, the ID of a model the config registers |
| -n, --name | option | string |  | - | Name of the element |
| -o, --output | option | path |  | - | Output directory path |
| --dry-run | option | boolean |  | false | Preview generated file content without writing |

### Examples

```bash
speckeeper new requirement --name "User Login"
speckeeper new entity --dry-run
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Element created |
| 1 | Creation error |

---

## CMD-SCAFFOLD: scaffold

Generate _models/ from a mermaid flowchart definition

### Usage

```bash
speckeeper scaffold [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -s, --source | option | path | ✓ | - | Path to Markdown file containing mermaid flowchart |
| -o, --output | option | path |  | design/ | Output directory |
| -F, --force | option | boolean |  | false | Overwrite existing files |
| --dry-run | option | boolean |  | false | Preview generated files without writing |
| --format | option | enum (ts, yaml) |  | ts | Spec data format: ts (default) or yaml |

### Examples

```bash
speckeeper scaffold --source requirements.md
speckeeper scaffold -s spec.md --dry-run
speckeeper scaffold --source arch.md --format yaml
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Scaffold successful |
| 1 | Scaffold error |

---

## CMD-AUDIT-REQ: audit-requirements

Semantic requirement quality audit via LLM (verifiability, ambiguity, granularity, terminology, design-mixing)

### Usage

```bash
speckeeper audit-requirements [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -c, --config | option | path |  | - | Path to config file |
| -a, --adapter | option | enum (claude, openai, gemini, mock) |  | - | SDK adapter for LLM execution |
| --model | option | string |  | - | LLM model override |
| --fail-on | option | enum (warning, error, critical) |  | error | Minimum severity for non-zero exit |
| -o, --output | option | path |  | - | Write result to file instead of stdout |
| --report-format | option | enum (json, text, yaml) |  | json | Output format for audit report |
| -l, --log-file | option | path |  | - | Write agent progress log to this file path |
| --show-prompt | option | boolean |  | false | Display constructed LLM prompt on stderr |

### Examples

```bash
speckeeper audit-requirements
speckeeper audit-requirements --adapter openai --show-prompt
speckeeper audit-requirements --report-format json --output audit.json
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | No blocking findings |
| 1 | Unexpected error |
| 2 | Configuration or input error |
| 10 | Completed with blocking findings |
| 11 | Runtime dependency missing |
| 12 | LLM provider or adapter error |

---

## CMD-PROPOSE-TRACE: propose-trace-links

Propose candidate traceability links between specs with confidence scores and rationale

### Usage

```bash
speckeeper propose-trace-links [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -c, --config | option | path |  | - | Path to config file |
| -a, --adapter | option | enum (claude, openai, gemini, mock) |  | - | SDK adapter for LLM execution |
| --model | option | string |  | - | LLM model override |
| --fail-on | option | enum (warning, error, critical) |  | error | Minimum severity for non-zero exit |
| -o, --output | option | path |  | - | Write result to file instead of stdout |
| --report-format | option | enum (json, text, yaml) |  | json | Output format for report |
| -l, --log-file | option | path |  | - | Write agent progress log to this file path |
| --show-prompt | option | boolean |  | false | Display constructed LLM prompt on stderr |

### Examples

```bash
speckeeper propose-trace-links
speckeeper propose-trace-links --adapter claude --report-format json
speckeeper propose-trace-links --show-prompt
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | No blocking findings |
| 1 | Unexpected error |
| 2 | Configuration or input error |
| 10 | Completed with blocking findings |
| 11 | Runtime dependency missing |
| 12 | LLM provider or adapter error |

---

## CMD-EXPLAIN-IMPACT: explain-impact

Translate impact analysis JSON (from stdin) into human-readable explanation for PM/executive audiences

### Usage

```bash
speckeeper explain-impact [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -a, --adapter | option | enum (claude, openai, gemini, mock) |  | - | SDK adapter for LLM execution |
| --model | option | string |  | - | LLM model override |
| --fail-on | option | enum (warning, error, critical) |  | error | Minimum severity for non-zero exit |
| -o, --output | option | path |  | - | Write result to file instead of stdout |
| --report-format | option | enum (json, text, yaml) |  | json | Output format for report |
| -l, --log-file | option | path |  | - | Write agent progress log to this file path |
| --show-prompt | option | boolean |  | false | Display constructed LLM prompt on stderr |

### Examples

```bash
speckeeper impact FR-001 --format json | speckeeper explain-impact
speckeeper impact ENT-ORDER --format json | speckeeper explain-impact --adapter claude
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Explanation completed |
| 1 | Unexpected error |
| 2 | Input error (no input on stdin, or an invalid argument) |
| 10 | Completed with blocking findings |
| 11 | Runtime dependency missing |
| 12 | LLM provider or adapter error |

---

## CMD-PROPOSE-AC: propose-acceptance-criteria

Propose testable acceptance criteria in Given/When/Then format for specified specs

### Usage

```bash
speckeeper propose-acceptance-criteria [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| <specIds> | argument | string |  | - | Spec IDs to propose criteria for (defaults to all) |
| -c, --config | option | path |  | - | Path to config file |
| -a, --adapter | option | enum (claude, openai, gemini, mock) |  | - | SDK adapter for LLM execution |
| --model | option | string |  | - | LLM model override |
| --fail-on | option | enum (warning, error, critical) |  | error | Minimum severity for non-zero exit |
| -o, --output | option | path |  | - | Write result to file instead of stdout |
| --report-format | option | enum (json, text, yaml) |  | json | Output format for report |
| -l, --log-file | option | path |  | - | Write agent progress log to this file path |
| --show-prompt | option | boolean |  | false | Display constructed LLM prompt on stderr |

### Examples

```bash
speckeeper propose-acceptance-criteria
speckeeper propose-acceptance-criteria FR-001 FR-002
speckeeper propose-acceptance-criteria --adapter gemini --show-prompt
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | No blocking findings |
| 1 | Unexpected error |
| 2 | Configuration or input error |
| 10 | Completed with blocking findings |
| 11 | Runtime dependency missing |
| 12 | LLM provider or adapter error |

---

## CMD-REVIEW: review

Judge the declared review checks per target with an LLM and record the judgments; only targets whose record is missing or stale are judged

### Usage

```bash
speckeeper review [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -c, --config | option | path |  | - | Path to config file |
| --check | option | array |  | - | Judge only these checks |
| --target | option | array |  | - | Judge only these targets |
| --adapter | option | enum (claude, openai, gemini, mock) |  | - | SDK adapter for LLM execution (default from review.adapter, else claude) |
| --model | option | string |  | - | LLM model override |
| --concurrency | option | number |  | 2 | Number of targets judged in parallel |
| --force | option | boolean |  | false | Judge every selected target, fresh or not |
| --dry-run | option | boolean |  | false | List the targets to judge and to skip with their reasons and the estimated tokens, without calling the LLM |
| --show-packet | option | boolean |  | false | Print the packets of the selected targets without calling the LLM |
| --require-judge | option | boolean |  | false | Exit 14 instead of skipping when no LLM credentials are available |
| --allow-api-key | option | boolean |  | false | Allow API-key billing for this run even when review.allowApiKey is false |
| --max-targets | option | number |  | - | Judge at most this many targets in this run |
| --prune | option | boolean |  | false | Remove records whose check or target no longer exists |
| --emit | option | path |  | - | Write the packets of the targets to judge into this directory instead of calling the LLM |
| -f, --format | option | enum (text, json) |  | text | Output format |
| --show-prompt | option | boolean |  | false | Same as --show-packet (the flag every LLM command carries) |

### Examples

```bash
speckeeper review
speckeeper review --dry-run
speckeeper review --check req-verifiability --target REQ-012 --force
speckeeper review --emit review-packets
speckeeper review --prune
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Review completed, or skipped because no LLM credentials are available |
| 1 | Configuration error, or a target whose output stayed invalid after one correction |
| 11 | Runtime dependency missing (@aaac/runtime) |
| 12 | LLM provider or adapter error, including usage limits; records already written are kept |
| 13 | An API key would be used while review.allowApiKey is false |
| 14 | --require-judge was given and no LLM credentials are available |

---

## CMD-REVIEW-INGEST: review.ingest

Record externally produced review results whose packet hash is current

### Usage

```bash
speckeeper review.ingest [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| <dir> | argument | path | ✓ | - | Directory holding the results |
| -c, --config | option | path |  | - | Path to config file |

### Examples

```bash
speckeeper review ingest review-packets
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Every result was recorded |
| 1 | A result was rejected, or a configuration error |

---

## CMD-REVIEW-REBASELINE: review.rebaseline

Accept stale records as current without calling the LLM, keeping their findings and recording the reason

### Usage

```bash
speckeeper review.rebaseline [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -c, --config | option | path |  | - | Path to config file |
| --reason | option | string | ✓ | - | Why the change cannot affect the verdict (recorded) |
| --check | option | array |  | - | Rebaseline only these checks |
| --target | option | array |  | - | Rebaseline only these targets |
| --dry-run | option | boolean |  | false | List the targets to rebaseline and their changed inputs without writing |

### Examples

```bash
speckeeper review rebaseline --reason "fix a typo in the prompt" --check req-verifiability
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Rebaseline completed |
| 1 | Configuration error |

---

## CMD-CONVERT: convert

Convert a TS spec data file to YAML format

### Usage

```bash
speckeeper convert [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| <file> | argument | path | ✓ | - | Path to TS spec data file |
| -o, --output | option | path |  | - | Output file path (default: same name with .yaml extension) |
| -n, --dry-run | option | boolean |  | false | Preview conversion without writing |

### Examples

```bash
speckeeper convert design/glossary.ts
speckeeper convert design/requirements.ts --output reqs.yaml
speckeeper convert design/glossary.ts --dry-run
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Conversion successful |
| 1 | Conversion error |

---

## CMD-IMPACT: impact

Analyze the change impact scope of a specified ID

### Usage

```bash
speckeeper impact [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| <id> | argument | string | ✓ | - | ID to analyze |
| -c, --config | option | path |  | - | Path to config file |
| -d, --depth | option | number |  | 3 | Analysis depth (reference tracking level) |
| --direction | option | enum (upstream, downstream, both) |  | both | Analysis direction |
| -f, --format | option | enum (text, json, mermaid) |  | text | Output format |

### Examples

```bash
speckeeper impact REQ-001
speckeeper impact ENT-ORDER --depth 5
speckeeper impact COMP-API --direction downstream
speckeeper impact UC-001 --format mermaid
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Analysis successful |
| 1 | Target ID not found |

---

## CMD-INSIGHTS: insights

Export spec relation edges as ExternalInsight JSON

### Usage

```bash
speckeeper insights [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -f, --format | option | enum (json) |  | json | Output format (json only) |
| --project-root | option | path |  | . | Project root directory containing speckeeper.config |
| -c, --config | option | path |  | - | Path to config file |

### Examples

```bash
speckeeper insights
speckeeper insights --format json
speckeeper insights --format json --project-root .
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | ExternalInsight JSON emitted to stdout |
| 1 | Export failed (config error or internal error) |

---

## CMD-AGENTS: agents

Output the full resolved agent DSL as structured data

### Usage

```bash
speckeeper agents [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -F, --format | option | enum (yaml, json) |  | yaml | Output format |

### Examples

```bash
speckeeper agents
speckeeper agents --format json
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Resolved DSL emitted to stdout |
| 1 | Failed to load embedded DSL |

---

## CMD-EXTRACT: extract

Extract the contract specification for this CLI tool

### Usage

```bash
speckeeper extract [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| <commands> | argument | string |  | - | Command IDs to extract, in dot notation |
| -a, --all | option | boolean |  | false | Extract all commands |
| --include-meta | option | boolean |  | true | Include extraction metadata |
| --no-include-meta | option | boolean |  | - | Leave out the extraction metadata |
| -F, --format | option | enum (yaml, json) |  | yaml | Output format |

### Examples

```bash
speckeeper extract --all
speckeeper extract --all --format json
speckeeper extract speckeeper.lint
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Contract specification emitted to stdout |
| 2 | Neither command IDs nor --all was specified |

---

## CMD-SSOT-RESOLVE: ssot.resolve

Print the resolved Contract of one SSOT Contract, or the composed documents of one Instance file, as JSON

### Usage

```bash
speckeeper ssot.resolve [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -r, --root | option | path |  | . | Directory that holds the Contract and Instance files |
| -c, --contract | option | string |  | - | Contract to resolve, as <id> or <id>@<version> (exclusive with --instance) |
| --instance | option | path |  | - | Instance file to compose, relative to the root directory (exclusive with --contract) |

### Examples

```bash
speckeeper ssot resolve --contract speckeeper.functional-requirement@1.0.0
speckeeper ssot resolve --instance ssot/instances/relation.yaml
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | The Contract was resolved, or the documents of the Instance file were composed |
| 2 | Input error or resolution error |

---

## CMD-SSOT-VALIDATE: ssot.validate

Validate every Instance of ssot.config.yaml against its resolved Schema and all invariants

### Usage

```bash
speckeeper ssot.validate [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -r, --root | option | path |  | . | Directory that holds the Contract and Instance files |
| -c, --contract | option | array |  | - | Validate only the Instances of these Contracts and their descendants |
| --strict | option | boolean |  | false | Make a violation of severity warning fail the run |

### Examples

```bash
speckeeper ssot validate
speckeeper ssot validate --strict
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | No violation that fails the run was found |
| 1 | A violation of severity error was found, or with --strict one of severity warning |
| 2 | Input error or resolution error |

---

## CMD-SSOT-GENERATE: ssot.generate

Run the Renderer Contracts of ssot.config.yaml and write the generated files

### Usage

```bash
speckeeper ssot.generate [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -r, --root | option | path |  | . | Directory that holds the Contract and Instance files |
| --check | option | boolean |  | false | Do not write; report drift between the generated content and the files on disk |
| --content | option | boolean |  | false | Do not write; report as --check does with the generated content of each file |
| --renderer | option | array |  | - | Run only these Renderer Contracts |

### Examples

```bash
speckeeper ssot generate
speckeeper ssot generate --check
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | Generation finished, or with --check or --content no drift was found |
| 1 | With --check or --content, a generated file differs from the file on disk |
| 2 | Input error or resolution error |

---

## CMD-SSOT-IMPACT: ssot.impact

List the Instances affected by a change of one Instance, following Relations in reverse

### Usage

```bash
speckeeper ssot.impact [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -r, --root | option | path |  | . | Directory that holds the Contract and Instance files |
| -t, --target | option | string | ✓ | - | Instance to start from, as <contract id>:<instance id> |
| --relation | option | array |  | - | Follow only Relations with these names |
| --file | option | path |  | - | The document that holds the target, relative to the root directory |

### Examples

```bash
speckeeper ssot impact --target speckeeper.functional-requirement:FR-100
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | The affected Instances were listed |
| 2 | Input error or resolution error |

---

## CMD-SSOT-COMPILE-BEHAVIORS: ssot.compile-behaviors

契約から型と検査コードを生成する

### Usage

```bash
speckeeper ssot.compile-behaviors [options]
```

### Parameters

| Name | Kind | Type | Required | Default | Description |
|------|------|------|----------|---------|-------------|
| -r, --root | option | path |  | . | 契約のルート |
| --out | option | path |  | - | 出力先 |
| --lang | option | enum (javascript, go, rust, python, php) |  | javascript | 生成言語 |
| --package | option | string |  | - | 生成先のパッケージ名または名前空間 |
| --leaf-import | option | string |  | - | Leaf 実装の場所 |
| -c, --contract | option | array |  | - | 対象契約 |
| --validators | option | boolean |  | false | 検査関数を含める |
| --documents | option | boolean |  | false | 文書を含める |
| --embed | option | array |  | - | 組み込む文書 |
| --embed-text | option | array |  | - | 組み込むテキスト |
| --check | option | boolean |  | false | 書き込まずに差分を確認する |

### Examples

```bash
speckeeper ssot compile-behaviors --lang python --out generated
```

### Exit Codes

| Code | Description |
|------|-------------|
| 0 | 生成完了または差分なし |
| 1 | 生成結果と差分あり |
| 2 | 入力または解決のエラー |

---
