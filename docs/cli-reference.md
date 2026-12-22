# speckeeper CLI

TypeScript-first specification validation framework — validate design consistency, external SSOT integrity, and traceability with type-safe TypeScript DSL. Supports design lint, external source checks (OpenAPI, DDL, annotations), drift detection, impact analysis, and scaffolding from Mermaid flowcharts.

**Version:** 0.21.0

## Table of Contents

- [speckeeper](#speckeeper)
  - [init](#speckeeper-init)
  - [build](#speckeeper-build)
  - [lint](#speckeeper-lint)
  - [drift](#speckeeper-drift)
  - [check](#speckeeper-check)
  - [new](#speckeeper-new)
  - [impact](#speckeeper-impact)
  - [insights](#speckeeper-insights)
  - [scaffold](#speckeeper-scaffold)
  - [convert](#speckeeper-convert)
  - [audit-requirements](#speckeeper-audit-requirements)
  - [propose-trace-links](#speckeeper-propose-trace-links)
  - [explain-impact](#speckeeper-explain-impact)
  - [propose-acceptance-criteria](#speckeeper-propose-acceptance-criteria)
  - [review](#speckeeper-review)
  - [review.ingest](#speckeeper-review-ingest)
  - [review.rebaseline](#speckeeper-review-rebaseline)
  - [agents](#speckeeper-agents)
  - [ssot.compile-behaviors](#speckeeper-ssot-compile-behaviors)
  - [ssot.resolve](#speckeeper-ssot-resolve)
  - [ssot.validate](#speckeeper-ssot-validate)
  - [ssot.generate](#speckeeper-ssot-generate)
  - [ssot.impact](#speckeeper-ssot-impact)

---

## speckeeper

Requirements and design management framework with TypeScript DSL.

### Global Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--version` | -V | No |  | Print version and exit. |
| `--help` | -h | No |  | Show help and exit. |

### Environment Variables

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | API key for Gemini adapter. |
| `OPENAI_API_KEY` | API key for OpenAI adapter. |
| `ANTHROPIC_API_KEY` | API key for Anthropic/Claude adapter. |

### init

Initialize a new speckeeper project with starter templates.

Copies starter template files (speckeeper.config.ts, design/ directory structure) into the current project. Provides a minimal working setup with generic models and example specs. A package.json that is created depends on the version of the speckeeper that ran the command.

**Usage:**

```
speckeeper init
```
```
speckeeper init --force
```
```
speckeeper init --format yaml
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--force` | -F | No | `false` | Overwrite existing files. |
| `--format` |  | No | `"ts"` | Spec data format: ts (default) or yaml. |

#### Exit Codes

**Exit 0:** Project initialized successfully.

- **stdout:** format=`text`

**Exit 1:** Nothing was initialized (the project is already initialized and --force is not given, or the package has no templates).

- **stderr:** format=`text`

---

### build

Generate docs/ and specs/ from TypeScript models.

Loads the design TypeScript models and generates the machine-readable specs/ and the human-readable docs/ output.

**Usage:**

```
speckeeper build
```
```
speckeeper build --output ./out
```
```
speckeeper build --verbose
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |
| `--output` | -o | No |  | Base directory the docs/ and specs/ trees are written under. Default: the folder of the config file that was found; the current directory with --config or without a config file. |
| `--verbose` | -v | No | `false` | Show detailed output. |

#### Exit Codes

**Exit 0:** Build completed successfully.

- **stdout:** format=`text`

**Exit 1:** Build failed (config error, model loading error, or generation error).

- **stderr:** format=`text`

---

### lint

Check design integrity (ID duplicates, references, layer violations, etc.).

Validates design models for structural integrity. Checks include ID uniqueness, ID naming conventions, reference integrity, circular dependency detection, phase gate enforcement, and custom model-specific lint rules. A spec written in TypeScript that violates its model's schema is an error (rule "schema") and is not passed to the model's lint rules; specs loaded from YAML / JSON are validated when loaded. Registered models with no spec at all are noted on stderr without changing the result.

**Usage:**

```
speckeeper lint
```
```
speckeeper lint --strict --format github
```
```
speckeeper lint --phase HLD
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |
| `--phase` | -p | No |  | Phase gate to check against: REQ, HLD, LLD, OPS. |
| `--strict` | -s | No | `false` | Treat warnings as errors. |
| `--format` | -f | No | `"text"` | Output format: text, json, github. |

#### Exit Codes

**Exit 0:** No lint issues found.

- **stdout:** format=`{options.format}`

**Exit 1:** Lint issues found (errors or warnings with --strict).

- **stdout:** format=`{options.format}`

#### Extensions

```yaml
x-agent:
  idempotent: true
```

---

### drift

Check if generated files have been manually edited.

Compares generated files against their expected content to detect manual edits (drift). Useful for CI pipelines to ensure generated docs/ files stay in sync with model definitions.

**Usage:**

```
speckeeper drift
```
```
speckeeper drift --fail-on-drift
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |
| `--update` | -u | No | `false` | Rewrite drifted and missing generated files with their expected content. |
| `--format` | -f | No | `"text"` | Output format: text, json, diff. |
| `--fail-on-drift` |  | No | `false` | Exit with code 1 if drift is detected (for CI). |

#### Exit Codes

**Exit 0:** No drift detected.

- **stdout:** format=`{options.format}`

**Exit 1:** Drift detected (with --fail-on-drift).

- **stdout:** format=`{options.format}`

#### Extensions

```yaml
x-agent:
  idempotent: true
```

---

### check

Check external SSOT conformance (including custom models).

Validates specifications against actual implementation artifacts using a global source scan. Performs existence checks, optional structural checks (via deep validation), and optional type checks. Sources include OpenAPI, DDL, annotations, and custom scanners. Sources are scanned even when there is no spec; registered models with no spec at all are noted on stderr without changing the result. With --coverage, the run fails when the coverage rate of a coverage checker or the transitive coverage is below coverage.threshold. The built-in rates are compared unrounded and shown cut off to a whole percent.

**Usage:**

```
speckeeper check
```
```
speckeeper check openapi --verbose
```
```
speckeeper check --coverage
```

#### Arguments

| Name | Required | Description |
|---|---|---|
| `type` | No | Source type to scan: the type of a configured source (built in: openapi, ddl, annotation), or all, the default. |

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |
| `--strict` |  | No | `false` | Treat warnings as errors. |
| `--verbose` | -v | No | `false` | Show detailed output. |
| `--coverage` |  | No | `false` | Check if all testable acceptance criteria are covered by TestRefs. |

#### Exit Codes

**Exit 0:** All checks passed.

- **stdout:** format=`text`

**Exit 1:** Check failures found.

- **stdout:** format=`text`

#### Extensions

```yaml
x-agent:
  idempotent: true
```

---

### new

Create a new element with auto-generated ID.

Generates a new design element file with a unique auto-generated ID based on the model's ID prefix and existing elements.

**Usage:**

```
speckeeper new requirement --name "User Authentication"
```
```
speckeeper new entity
```

#### Arguments

| Name | Required | Description |
|---|---|---|
| `type` | Yes | Element type to create: the ID of a model the config registers. |

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--name` | -n | No |  | Name of the element. |
| `--output` | -o | No |  | Output directory path. |
| `--dry-run` |  | No | `false` | Preview generated file content without writing. |

#### Exit Codes

**Exit 0:** Element file created (or previewed with --dry-run).

- **stdout:** format=`text`

**Exit 1:** Creation failed (the type is not a model the config registers, or the file exists).

- **stderr:** format=`text`

---

### impact

Analyze impact of changes to an ID.

Performs change impact analysis by traversing the relation graph starting from the specified spec ID.

**Usage:**

```
speckeeper impact FR-001
```
```
speckeeper impact ENT-ORDER --depth 5
```
```
speckeeper impact COMP-AUTH --format mermaid
```

#### Arguments

| Name | Required | Description |
|---|---|---|
| `id` | Yes | Spec ID to analyze (e.g. REQ-001, ENT-ORDER). |

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |
| `--depth` | -d | No | `3` | Analysis depth (reference tracking level). |
| `--direction` |  | No | `"both"` | Analysis direction: upstream, downstream, both. |
| `--format` | -f | No | `"text"` | Output format: text, json, mermaid. |

#### Exit Codes

**Exit 0:** Impact analysis completed.

- **stdout:** format=`{options.format}`

**Exit 1:** Analysis failed (ID not found or config error).

- **stderr:** format=`text`

#### Extensions

```yaml
x-agent:
  idempotent: true
```

---

### insights

Export spec relation edges as ExternalInsight JSON.

Walks all design spec relations and outputs structured edges for agent-contracts-analyzer External Insight Provider integration.

**Usage:**

```
speckeeper insights --format json
```
```
speckeeper insights --format json --project-root .
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--format` | -f | No | `"json"` | Output format (json only). |
| `--project-root` |  | No | `"."` | Project root directory containing speckeeper.config. |
| `--config` | -c | No |  | Path to config file. |

#### Exit Codes

**Exit 0:** ExternalInsight JSON emitted to stdout.

- **stdout:** format=`json`

**Exit 1:** Export failed (config error or internal error).

- **stderr:** format=`text`

#### Extensions

```yaml
x-agent:
  idempotent: true
```

---

### scaffold

Generate _models/ from a Mermaid flowchart definition.

Parses a Mermaid flowchart from a Markdown file and generates TypeScript model classes, spec data files, and an index file.

**Usage:**

```
speckeeper scaffold --source requirements.md
```
```
speckeeper scaffold --source flow.md --output design/ --force
```
```
speckeeper scaffold --source arch.md --dry-run
```
```
speckeeper scaffold --source arch.md --format yaml
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--source` | -s | Yes |  | Path to Markdown file containing Mermaid flowchart. |
| `--output` | -o | No | `"design/"` | Output directory. |
| `--force` | -F | No | `false` | Overwrite existing files. |
| `--dry-run` |  | No | `false` | Preview generated files without writing. |
| `--format` |  | No | `"ts"` | Spec data format: ts (default) or yaml. |

#### Exit Codes

**Exit 0:** Model files generated (or previewed with --dry-run).

- **stdout:** format=`text`

**Exit 1:** Scaffold failed.

- **stderr:** format=`text`

#### Extensions

```yaml
x-agent:
  recommended_before_use:
    - Run with --dry-run first to preview generated files
```

---

### convert

Convert a TS spec data file to YAML format.

Reads a TypeScript spec data file that exports a SpecModule via defineSpecs(), extracts model IDs and spec data, and writes the equivalent YAML file. An output file that already exists is not overwritten. Supports --dry-run for preview.

**Usage:**

```
speckeeper convert design/glossary.ts
```
```
speckeeper convert design/requirements.ts --output reqs.yaml
```
```
speckeeper convert design/glossary.ts --dry-run
```

#### Arguments

| Name | Required | Description |
|---|---|---|
| `file` | Yes | Path to TS spec data file. |

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--output` | -o | No |  | Output file path (default: same name with .yaml extension). |
| `--dry-run` | -n | No | `false` | Preview conversion without writing. |

#### Exit Codes

**Exit 0:** Conversion completed (or previewed with --dry-run).

- **stdout:** format=`text`

**Exit 1:** Conversion failed (file not found, invalid module, output file already exists, or write error).

- **stderr:** format=`text`

---

### audit-requirements

Run LLM-based requirement quality audit.

Performs semantic analysis of design specs using LLM to identify quality issues that static lint cannot detect.

**Usage:**

```
speckeeper audit-requirements
```
```
speckeeper audit-requirements --adapter gemini --show-prompt
```
```
speckeeper audit-requirements --report-format json --output audit.json
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |
| `--adapter` | -a | No |  | SDK adapter to use for LLM execution. |
| `--model` |  | No |  | LLM model override. |
| `--fail-on` |  | No | `"error"` | Minimum severity that causes a non-zero exit. |
| `--output` | -o | No |  | Write result to a file instead of stdout. |
| `--report-format` |  | No | `"json"` | Output format for the audit report. |
| `--log-file` | -l | No |  | Write agent progress log to this file path. |
| `--show-prompt` |  | No | `false` | Output the constructed prompt without calling the LLM API. |

#### Exit Codes

**Exit 0:** Audit completed, no blocking findings.

- **stdout:** format=`{options.report-format}`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `summary` | `string` | Yes |  |
  | `riskLevel` | `"low" \| "medium" \| "high" \| "critical"` | Yes |  |
  | `findings` | `object[]` | Yes |  |
  | `findings[].id` | `string` | No | Unique finding identifier. |
  | `findings[].severity` | `"info" \| "warning" \| "error" \| "critical"` | Yes |  |
  | `findings[].category` | `string` | Yes | Finding category (e.g. verifiability, ambiguity, granularity). |
  | `findings[].target` | `string` | No | Target of the finding (spec ID, model type). |
  | `findings[].location` | `string` | No | Location within the target. |
  | `findings[].message` | `string` | Yes |  |
  | `findings[].recommendation` | `string` | No |  |
  | `findings[].confidence` | `number (min: 0, max: 1)` | No | Confidence score (0-1) for LLM-generated findings. |
  | `findings[].evidence` | `object[]` | No |  |
  | `findings[].evidence[].kind` | `enum(7 values)` | Yes |  |
  | `findings[].evidence[].target` | `string` | No | Target identifier (file path, command ID, schema name). |
  | `findings[].evidence[].location` | `string` | No | Location within the target (line number, JSON pointer). |
  | `findings[].evidence[].excerpt` | `string` | No | Relevant excerpt from the target. |
  | `findings[].details` | `Record<string, any>` | No |  |
  | `recommendedActions` | `object[]` | No |  |
  | `recommendedActions[].kind` | `enum(6 values)` | Yes |  |
  | `recommendedActions[].title` | `string` | Yes |  |
  | `recommendedActions[].command` | `string` | No | CLI command to run (for run_command kind). |
  | `recommendedActions[].target` | `string` | No | Target file or resource. |
  | `recommendedActions[].rationale` | `string` | No |  |
  | `metadata` | `object` | No |  |
  | `metadata.tool` | `string` | No |  |
  | `metadata.command` | `string` | No |  |
  | `metadata.version` | `string` | No |  |
  | `metadata.generatedAt` | `string` | No |  |
  | `metadata.adapter` | `string` | No |  |
  | `metadata.model` | `string` | No |  |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "description": "Top-level result from an agent audit. Canonical schema for agent interoperability across toolchains.",
    "required": [
      "summary",
      "riskLevel",
      "findings"
    ],
    "properties": {
      "summary": {
        "type": "string"
      },
      "riskLevel": {
        "type": "string",
        "enum": [
          "low",
          "medium",
          "high",
          "critical"
        ]
      },
      "findings": {
        "type": "array",
        "items": {
          "type": "object",
          "description": "A single finding from an agent audit or analysis.",
          "required": [
            "severity",
            "category",
            "message"
          ],
          "properties": {
            "id": {
              "type": "string",
              "description": "Unique finding identifier."
            },
            "severity": {
              "type": "string",
              "enum": [
                "info",
                "warning",
                "error",
                "critical"
              ]
            },
            "category": {
              "type": "string",
              "description": "Finding category (e.g. verifiability, ambiguity, granularity)."
            },
            "target": {
              "type": "string",
              "description": "Target of the finding (spec ID, model type)."
            },
            "location": {
              "type": "string",
              "description": "Location within the target."
            },
            "message": {
              "type": "string"
            },
            "recommendation": {
              "type": "string"
            },
            "confidence": {
              "type": "number",
              "minimum": 0,
              "maximum": 1,
              "description": "Confidence score (0-1) for LLM-generated findings."
            },
            "evidence": {
              "type": "array",
              "items": {
                "type": "object",
                "description": "Evidence supporting an agent finding.",
                "required": [
                  "kind"
                ],
                "properties": {
                  "kind": {
                    "type": "string",
                    "enum": [
                      "file",
                      "command",
                      "schema",
                      "diff",
                      "stdout",
                      "stderr",
                      "text"
                    ]
                  },
                  "target": {
                    "type": "string",
                    "description": "Target identifier (file path, command ID, schema name)."
                  },
                  "location": {
                    "type": "string",
                    "description": "Location within the target (line number, JSON pointer)."
                  },
                  "excerpt": {
                    "type": "string",
                    "description": "Relevant excerpt from the target."
                  }
                }
              }
            },
            "details": {
              "type": "object",
              "additionalProperties": true
            }
          }
        }
      },
      "recommendedActions": {
        "type": "array",
        "items": {
          "type": "object",
          "description": "A recommended action from an agent audit.",
          "required": [
            "kind",
            "title"
          ],
          "properties": {
            "kind": {
              "type": "string",
              "enum": [
                "run_command",
                "edit_file",
                "review",
                "confirm",
                "block",
                "ignore"
              ]
            },
            "title": {
              "type": "string"
            },
            "command": {
              "type": "string",
              "description": "CLI command to run (for run_command kind)."
            },
            "target": {
              "type": "string",
              "description": "Target file or resource."
            },
            "rationale": {
              "type": "string"
            }
          }
        }
      },
      "metadata": {
        "type": "object",
        "properties": {
          "tool": {
            "type": "string"
          },
          "command": {
            "type": "string"
          },
          "version": {
            "type": "string"
          },
          "generatedAt": {
            "type": "string"
          },
          "adapter": {
            "type": "string"
          },
          "model": {
            "type": "string"
          }
        }
      }
    }
  }
  ```

  </details>

**Exit 1:** Unexpected error.

- **stderr:** format=`text`

**Exit 2:** Configuration or input error.

- **stderr:** format=`text`

**Exit 10:** Completed with blocking findings.

- **stdout:** format=`{options.report-format}`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `summary` | `string` | Yes |  |
  | `riskLevel` | `"low" \| "medium" \| "high" \| "critical"` | Yes |  |
  | `findings` | `object[]` | Yes |  |
  | `findings[].id` | `string` | No | Unique finding identifier. |
  | `findings[].severity` | `"info" \| "warning" \| "error" \| "critical"` | Yes |  |
  | `findings[].category` | `string` | Yes | Finding category (e.g. verifiability, ambiguity, granularity). |
  | `findings[].target` | `string` | No | Target of the finding (spec ID, model type). |
  | `findings[].location` | `string` | No | Location within the target. |
  | `findings[].message` | `string` | Yes |  |
  | `findings[].recommendation` | `string` | No |  |
  | `findings[].confidence` | `number (min: 0, max: 1)` | No | Confidence score (0-1) for LLM-generated findings. |
  | `findings[].evidence` | `object[]` | No |  |
  | `findings[].evidence[].kind` | `enum(7 values)` | Yes |  |
  | `findings[].evidence[].target` | `string` | No | Target identifier (file path, command ID, schema name). |
  | `findings[].evidence[].location` | `string` | No | Location within the target (line number, JSON pointer). |
  | `findings[].evidence[].excerpt` | `string` | No | Relevant excerpt from the target. |
  | `findings[].details` | `Record<string, any>` | No |  |
  | `recommendedActions` | `object[]` | No |  |
  | `recommendedActions[].kind` | `enum(6 values)` | Yes |  |
  | `recommendedActions[].title` | `string` | Yes |  |
  | `recommendedActions[].command` | `string` | No | CLI command to run (for run_command kind). |
  | `recommendedActions[].target` | `string` | No | Target file or resource. |
  | `recommendedActions[].rationale` | `string` | No |  |
  | `metadata` | `object` | No |  |
  | `metadata.tool` | `string` | No |  |
  | `metadata.command` | `string` | No |  |
  | `metadata.version` | `string` | No |  |
  | `metadata.generatedAt` | `string` | No |  |
  | `metadata.adapter` | `string` | No |  |
  | `metadata.model` | `string` | No |  |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "description": "Top-level result from an agent audit. Canonical schema for agent interoperability across toolchains.",
    "required": [
      "summary",
      "riskLevel",
      "findings"
    ],
    "properties": {
      "summary": {
        "type": "string"
      },
      "riskLevel": {
        "type": "string",
        "enum": [
          "low",
          "medium",
          "high",
          "critical"
        ]
      },
      "findings": {
        "type": "array",
        "items": {
          "type": "object",
          "description": "A single finding from an agent audit or analysis.",
          "required": [
            "severity",
            "category",
            "message"
          ],
          "properties": {
            "id": {
              "type": "string",
              "description": "Unique finding identifier."
            },
            "severity": {
              "type": "string",
              "enum": [
                "info",
                "warning",
                "error",
                "critical"
              ]
            },
            "category": {
              "type": "string",
              "description": "Finding category (e.g. verifiability, ambiguity, granularity)."
            },
            "target": {
              "type": "string",
              "description": "Target of the finding (spec ID, model type)."
            },
            "location": {
              "type": "string",
              "description": "Location within the target."
            },
            "message": {
              "type": "string"
            },
            "recommendation": {
              "type": "string"
            },
            "confidence": {
              "type": "number",
              "minimum": 0,
              "maximum": 1,
              "description": "Confidence score (0-1) for LLM-generated findings."
            },
            "evidence": {
              "type": "array",
              "items": {
                "type": "object",
                "description": "Evidence supporting an agent finding.",
                "required": [
                  "kind"
                ],
                "properties": {
                  "kind": {
                    "type": "string",
                    "enum": [
                      "file",
                      "command",
                      "schema",
                      "diff",
                      "stdout",
                      "stderr",
                      "text"
                    ]
                  },
                  "target": {
                    "type": "string",
                    "description": "Target identifier (file path, command ID, schema name)."
                  },
                  "location": {
                    "type": "string",
                    "description": "Location within the target (line number, JSON pointer)."
                  },
                  "excerpt": {
                    "type": "string",
                    "description": "Relevant excerpt from the target."
                  }
                }
              }
            },
            "details": {
              "type": "object",
              "additionalProperties": true
            }
          }
        }
      },
      "recommendedActions": {
        "type": "array",
        "items": {
          "type": "object",
          "description": "A recommended action from an agent audit.",
          "required": [
            "kind",
            "title"
          ],
          "properties": {
            "kind": {
              "type": "string",
              "enum": [
                "run_command",
                "edit_file",
                "review",
                "confirm",
                "block",
                "ignore"
              ]
            },
            "title": {
              "type": "string"
            },
            "command": {
              "type": "string",
              "description": "CLI command to run (for run_command kind)."
            },
            "target": {
              "type": "string",
              "description": "Target file or resource."
            },
            "rationale": {
              "type": "string"
            }
          }
        }
      },
      "metadata": {
        "type": "object",
        "properties": {
          "tool": {
            "type": "string"
          },
          "command": {
            "type": "string"
          },
          "version": {
            "type": "string"
          },
          "generatedAt": {
            "type": "string"
          },
          "adapter": {
            "type": "string"
          },
          "model": {
            "type": "string"
          }
        }
      }
    }
  }
  ```

  </details>

**Exit 11:** Runtime dependency missing (@aaac/runtime).

- **stderr:** format=`text`

**Exit 12:** LLM provider or adapter error.

- **stderr:** format=`text`

#### Extensions

```yaml
x-agent:
  dsl_task: audit-requirement-quality
  safeDryRunOption: show-prompt
  sideEffectNote: Makes network calls to the configured LLM provider when adapter is not mock. Filesystem write only when --output is specified.
  expectedDurationMs: 120000
  recommended_before_use:
    - Run with --show-prompt first to preview the prompt
  retryableExitCodes:
    - 1
    - 12
```

---

### propose-trace-links

LLM-based traceability link proposal.

Analyzes spec definitions and external source scan results to propose candidate traceability links.

**Usage:**

```
speckeeper propose-trace-links
```
```
speckeeper propose-trace-links --adapter claude --report-format json
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |
| `--adapter` | -a | No |  | SDK adapter to use for LLM execution. |
| `--model` |  | No |  | LLM model override. |
| `--fail-on` |  | No | `"error"` | Minimum severity that causes a non-zero exit. |
| `--output` | -o | No |  | Write result to a file instead of stdout. |
| `--report-format` |  | No | `"json"` | Output format for the report. |
| `--log-file` | -l | No |  | Write agent progress log to this file path. |
| `--show-prompt` |  | No | `false` | Output the constructed prompt without calling the LLM API. |

#### Exit Codes

**Exit 0:** Proposal completed, no blocking findings.

- **stdout:** format=`{options.report-format}`


  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "description": "Result of trace link proposal with candidate links.",
    "allOf": [
      {
        "type": "object",
        "description": "Top-level result from an agent audit. Canonical schema for agent interoperability across toolchains.",
        "required": [
          "summary",
          "riskLevel",
          "findings"
        ],
        "properties": {
          "summary": {
            "type": "string"
          },
          "riskLevel": {
            "type": "string",
            "enum": [
              "low",
              "medium",
              "high",
              "critical"
            ]
          },
          "findings": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A single finding from an agent audit or analysis.",
              "required": [
                "severity",
                "category",
                "message"
              ],
              "properties": {
                "id": {
                  "type": "string",
                  "description": "Unique finding identifier."
                },
                "severity": {
                  "type": "string",
                  "enum": [
                    "info",
                    "warning",
                    "error",
                    "critical"
                  ]
                },
                "category": {
                  "type": "string",
                  "description": "Finding category (e.g. verifiability, ambiguity, granularity)."
                },
                "target": {
                  "type": "string",
                  "description": "Target of the finding (spec ID, model type)."
                },
                "location": {
                  "type": "string",
                  "description": "Location within the target."
                },
                "message": {
                  "type": "string"
                },
                "recommendation": {
                  "type": "string"
                },
                "confidence": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1,
                  "description": "Confidence score (0-1) for LLM-generated findings."
                },
                "evidence": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "description": "Evidence supporting an agent finding.",
                    "required": [
                      "kind"
                    ],
                    "properties": {
                      "kind": {
                        "type": "string",
                        "enum": [
                          "file",
                          "command",
                          "schema",
                          "diff",
                          "stdout",
                          "stderr",
                          "text"
                        ]
                      },
                      "target": {
                        "type": "string",
                        "description": "Target identifier (file path, command ID, schema name)."
                      },
                      "location": {
                        "type": "string",
                        "description": "Location within the target (line number, JSON pointer)."
                      },
                      "excerpt": {
                        "type": "string",
                        "description": "Relevant excerpt from the target."
                      }
                    }
                  }
                },
                "details": {
                  "type": "object",
                  "additionalProperties": true
                }
              }
            }
          },
          "recommendedActions": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A recommended action from an agent audit.",
              "required": [
                "kind",
                "title"
              ],
              "properties": {
                "kind": {
                  "type": "string",
                  "enum": [
                    "run_command",
                    "edit_file",
                    "review",
                    "confirm",
                    "block",
                    "ignore"
                  ]
                },
                "title": {
                  "type": "string"
                },
                "command": {
                  "type": "string",
                  "description": "CLI command to run (for run_command kind)."
                },
                "target": {
                  "type": "string",
                  "description": "Target file or resource."
                },
                "rationale": {
                  "type": "string"
                }
              }
            }
          },
          "metadata": {
            "type": "object",
            "properties": {
              "tool": {
                "type": "string"
              },
              "command": {
                "type": "string"
              },
              "version": {
                "type": "string"
              },
              "generatedAt": {
                "type": "string"
              },
              "adapter": {
                "type": "string"
              },
              "model": {
                "type": "string"
              }
            }
          }
        }
      },
      {
        "type": "object",
        "required": [
          "candidateLinks"
        ],
        "properties": {
          "candidateLinks": {
            "type": "array",
            "items": {
              "type": "object",
              "required": [
                "from",
                "relation",
                "to",
                "confidence",
                "reason"
              ],
              "properties": {
                "from": {
                  "type": "string"
                },
                "relation": {
                  "type": "string"
                },
                "to": {
                  "type": "string"
                },
                "confidence": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1
                },
                "reason": {
                  "type": "string"
                }
              }
            }
          }
        }
      }
    ]
  }
  ```

  </details>

**Exit 1:** Unexpected error.

- **stderr:** format=`text`

**Exit 2:** Configuration or input error.

- **stderr:** format=`text`

**Exit 10:** Completed with blocking findings.

- **stdout:** format=`{options.report-format}`


  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "description": "Result of trace link proposal with candidate links.",
    "allOf": [
      {
        "type": "object",
        "description": "Top-level result from an agent audit. Canonical schema for agent interoperability across toolchains.",
        "required": [
          "summary",
          "riskLevel",
          "findings"
        ],
        "properties": {
          "summary": {
            "type": "string"
          },
          "riskLevel": {
            "type": "string",
            "enum": [
              "low",
              "medium",
              "high",
              "critical"
            ]
          },
          "findings": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A single finding from an agent audit or analysis.",
              "required": [
                "severity",
                "category",
                "message"
              ],
              "properties": {
                "id": {
                  "type": "string",
                  "description": "Unique finding identifier."
                },
                "severity": {
                  "type": "string",
                  "enum": [
                    "info",
                    "warning",
                    "error",
                    "critical"
                  ]
                },
                "category": {
                  "type": "string",
                  "description": "Finding category (e.g. verifiability, ambiguity, granularity)."
                },
                "target": {
                  "type": "string",
                  "description": "Target of the finding (spec ID, model type)."
                },
                "location": {
                  "type": "string",
                  "description": "Location within the target."
                },
                "message": {
                  "type": "string"
                },
                "recommendation": {
                  "type": "string"
                },
                "confidence": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1,
                  "description": "Confidence score (0-1) for LLM-generated findings."
                },
                "evidence": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "description": "Evidence supporting an agent finding.",
                    "required": [
                      "kind"
                    ],
                    "properties": {
                      "kind": {
                        "type": "string",
                        "enum": [
                          "file",
                          "command",
                          "schema",
                          "diff",
                          "stdout",
                          "stderr",
                          "text"
                        ]
                      },
                      "target": {
                        "type": "string",
                        "description": "Target identifier (file path, command ID, schema name)."
                      },
                      "location": {
                        "type": "string",
                        "description": "Location within the target (line number, JSON pointer)."
                      },
                      "excerpt": {
                        "type": "string",
                        "description": "Relevant excerpt from the target."
                      }
                    }
                  }
                },
                "details": {
                  "type": "object",
                  "additionalProperties": true
                }
              }
            }
          },
          "recommendedActions": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A recommended action from an agent audit.",
              "required": [
                "kind",
                "title"
              ],
              "properties": {
                "kind": {
                  "type": "string",
                  "enum": [
                    "run_command",
                    "edit_file",
                    "review",
                    "confirm",
                    "block",
                    "ignore"
                  ]
                },
                "title": {
                  "type": "string"
                },
                "command": {
                  "type": "string",
                  "description": "CLI command to run (for run_command kind)."
                },
                "target": {
                  "type": "string",
                  "description": "Target file or resource."
                },
                "rationale": {
                  "type": "string"
                }
              }
            }
          },
          "metadata": {
            "type": "object",
            "properties": {
              "tool": {
                "type": "string"
              },
              "command": {
                "type": "string"
              },
              "version": {
                "type": "string"
              },
              "generatedAt": {
                "type": "string"
              },
              "adapter": {
                "type": "string"
              },
              "model": {
                "type": "string"
              }
            }
          }
        }
      },
      {
        "type": "object",
        "required": [
          "candidateLinks"
        ],
        "properties": {
          "candidateLinks": {
            "type": "array",
            "items": {
              "type": "object",
              "required": [
                "from",
                "relation",
                "to",
                "confidence",
                "reason"
              ],
              "properties": {
                "from": {
                  "type": "string"
                },
                "relation": {
                  "type": "string"
                },
                "to": {
                  "type": "string"
                },
                "confidence": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1
                },
                "reason": {
                  "type": "string"
                }
              }
            }
          }
        }
      }
    ]
  }
  ```

  </details>

**Exit 11:** Runtime dependency missing (@aaac/runtime).

- **stderr:** format=`text`

**Exit 12:** LLM provider or adapter error.

- **stderr:** format=`text`

#### Extensions

```yaml
x-agent:
  dsl_task: propose-trace-links
  safeDryRunOption: show-prompt
  sideEffectNote: Makes network calls to the configured LLM provider when adapter is not mock. Filesystem write only when --output is specified.
  expectedDurationMs: 120000
  recommended_before_use:
    - Run with --show-prompt first to preview the prompt
  retryableExitCodes:
    - 1
    - 12
```

---

### explain-impact

LLM-based explanation of impact analysis output.

Reads JSON output from speckeeper impact on stdin and generates a human-readable explanation.

**Usage:**

```
speckeeper impact FR-001 --format json | speckeeper explain-impact
```
```
speckeeper impact ENT-ORDER --format json | speckeeper explain-impact --adapter claude
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--adapter` | -a | No |  | SDK adapter to use for LLM execution. |
| `--model` |  | No |  | LLM model override. |
| `--fail-on` |  | No | `"error"` | Minimum severity that causes a non-zero exit. |
| `--output` | -o | No |  | Write result to a file instead of stdout. |
| `--report-format` |  | No | `"json"` | Output format for the report. |
| `--log-file` | -l | No |  | Write agent progress log to this file path. |
| `--show-prompt` |  | No | `false` | Output the constructed prompt without calling the LLM API. |

#### Exit Codes

**Exit 0:** Explanation completed successfully.

- **stdout:** format=`{options.report-format}`


  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "description": "Human-readable explanation of impact analysis output.",
    "allOf": [
      {
        "type": "object",
        "description": "Top-level result from an agent audit. Canonical schema for agent interoperability across toolchains.",
        "required": [
          "summary",
          "riskLevel",
          "findings"
        ],
        "properties": {
          "summary": {
            "type": "string"
          },
          "riskLevel": {
            "type": "string",
            "enum": [
              "low",
              "medium",
              "high",
              "critical"
            ]
          },
          "findings": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A single finding from an agent audit or analysis.",
              "required": [
                "severity",
                "category",
                "message"
              ],
              "properties": {
                "id": {
                  "type": "string",
                  "description": "Unique finding identifier."
                },
                "severity": {
                  "type": "string",
                  "enum": [
                    "info",
                    "warning",
                    "error",
                    "critical"
                  ]
                },
                "category": {
                  "type": "string",
                  "description": "Finding category (e.g. verifiability, ambiguity, granularity)."
                },
                "target": {
                  "type": "string",
                  "description": "Target of the finding (spec ID, model type)."
                },
                "location": {
                  "type": "string",
                  "description": "Location within the target."
                },
                "message": {
                  "type": "string"
                },
                "recommendation": {
                  "type": "string"
                },
                "confidence": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1,
                  "description": "Confidence score (0-1) for LLM-generated findings."
                },
                "evidence": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "description": "Evidence supporting an agent finding.",
                    "required": [
                      "kind"
                    ],
                    "properties": {
                      "kind": {
                        "type": "string",
                        "enum": [
                          "file",
                          "command",
                          "schema",
                          "diff",
                          "stdout",
                          "stderr",
                          "text"
                        ]
                      },
                      "target": {
                        "type": "string",
                        "description": "Target identifier (file path, command ID, schema name)."
                      },
                      "location": {
                        "type": "string",
                        "description": "Location within the target (line number, JSON pointer)."
                      },
                      "excerpt": {
                        "type": "string",
                        "description": "Relevant excerpt from the target."
                      }
                    }
                  }
                },
                "details": {
                  "type": "object",
                  "additionalProperties": true
                }
              }
            }
          },
          "recommendedActions": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A recommended action from an agent audit.",
              "required": [
                "kind",
                "title"
              ],
              "properties": {
                "kind": {
                  "type": "string",
                  "enum": [
                    "run_command",
                    "edit_file",
                    "review",
                    "confirm",
                    "block",
                    "ignore"
                  ]
                },
                "title": {
                  "type": "string"
                },
                "command": {
                  "type": "string",
                  "description": "CLI command to run (for run_command kind)."
                },
                "target": {
                  "type": "string",
                  "description": "Target file or resource."
                },
                "rationale": {
                  "type": "string"
                }
              }
            }
          },
          "metadata": {
            "type": "object",
            "properties": {
              "tool": {
                "type": "string"
              },
              "command": {
                "type": "string"
              },
              "version": {
                "type": "string"
              },
              "generatedAt": {
                "type": "string"
              },
              "adapter": {
                "type": "string"
              },
              "model": {
                "type": "string"
              }
            }
          }
        }
      },
      {
        "type": "object",
        "required": [
          "explanation"
        ],
        "properties": {
          "explanation": {
            "type": "string"
          },
          "affectedArtifacts": {
            "type": "array",
            "items": {
              "type": "object",
              "required": [
                "type",
                "id",
                "summary"
              ],
              "properties": {
                "type": {
                  "type": "string",
                  "enum": [
                    "spec",
                    "api",
                    "ddl",
                    "test",
                    "annotation"
                  ]
                },
                "id": {
                  "type": "string"
                },
                "summary": {
                  "type": "string"
                }
              }
            }
          },
          "testConsiderations": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "releaseRisk": {
            "type": "string",
            "enum": [
              "low",
              "medium",
              "high"
            ]
          },
          "sourceCommand": {
            "type": "string"
          }
        }
      }
    ]
  }
  ```

  </details>

**Exit 1:** Unexpected error.

- **stderr:** format=`text`

**Exit 2:** Input error (no input on stdin, or an invalid argument).

- **stderr:** format=`text`

**Exit 10:** Completed with blocking findings.

- **stdout:** format=`{options.report-format}`


  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "description": "Human-readable explanation of impact analysis output.",
    "allOf": [
      {
        "type": "object",
        "description": "Top-level result from an agent audit. Canonical schema for agent interoperability across toolchains.",
        "required": [
          "summary",
          "riskLevel",
          "findings"
        ],
        "properties": {
          "summary": {
            "type": "string"
          },
          "riskLevel": {
            "type": "string",
            "enum": [
              "low",
              "medium",
              "high",
              "critical"
            ]
          },
          "findings": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A single finding from an agent audit or analysis.",
              "required": [
                "severity",
                "category",
                "message"
              ],
              "properties": {
                "id": {
                  "type": "string",
                  "description": "Unique finding identifier."
                },
                "severity": {
                  "type": "string",
                  "enum": [
                    "info",
                    "warning",
                    "error",
                    "critical"
                  ]
                },
                "category": {
                  "type": "string",
                  "description": "Finding category (e.g. verifiability, ambiguity, granularity)."
                },
                "target": {
                  "type": "string",
                  "description": "Target of the finding (spec ID, model type)."
                },
                "location": {
                  "type": "string",
                  "description": "Location within the target."
                },
                "message": {
                  "type": "string"
                },
                "recommendation": {
                  "type": "string"
                },
                "confidence": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1,
                  "description": "Confidence score (0-1) for LLM-generated findings."
                },
                "evidence": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "description": "Evidence supporting an agent finding.",
                    "required": [
                      "kind"
                    ],
                    "properties": {
                      "kind": {
                        "type": "string",
                        "enum": [
                          "file",
                          "command",
                          "schema",
                          "diff",
                          "stdout",
                          "stderr",
                          "text"
                        ]
                      },
                      "target": {
                        "type": "string",
                        "description": "Target identifier (file path, command ID, schema name)."
                      },
                      "location": {
                        "type": "string",
                        "description": "Location within the target (line number, JSON pointer)."
                      },
                      "excerpt": {
                        "type": "string",
                        "description": "Relevant excerpt from the target."
                      }
                    }
                  }
                },
                "details": {
                  "type": "object",
                  "additionalProperties": true
                }
              }
            }
          },
          "recommendedActions": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A recommended action from an agent audit.",
              "required": [
                "kind",
                "title"
              ],
              "properties": {
                "kind": {
                  "type": "string",
                  "enum": [
                    "run_command",
                    "edit_file",
                    "review",
                    "confirm",
                    "block",
                    "ignore"
                  ]
                },
                "title": {
                  "type": "string"
                },
                "command": {
                  "type": "string",
                  "description": "CLI command to run (for run_command kind)."
                },
                "target": {
                  "type": "string",
                  "description": "Target file or resource."
                },
                "rationale": {
                  "type": "string"
                }
              }
            }
          },
          "metadata": {
            "type": "object",
            "properties": {
              "tool": {
                "type": "string"
              },
              "command": {
                "type": "string"
              },
              "version": {
                "type": "string"
              },
              "generatedAt": {
                "type": "string"
              },
              "adapter": {
                "type": "string"
              },
              "model": {
                "type": "string"
              }
            }
          }
        }
      },
      {
        "type": "object",
        "required": [
          "explanation"
        ],
        "properties": {
          "explanation": {
            "type": "string"
          },
          "affectedArtifacts": {
            "type": "array",
            "items": {
              "type": "object",
              "required": [
                "type",
                "id",
                "summary"
              ],
              "properties": {
                "type": {
                  "type": "string",
                  "enum": [
                    "spec",
                    "api",
                    "ddl",
                    "test",
                    "annotation"
                  ]
                },
                "id": {
                  "type": "string"
                },
                "summary": {
                  "type": "string"
                }
              }
            }
          },
          "testConsiderations": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "releaseRisk": {
            "type": "string",
            "enum": [
              "low",
              "medium",
              "high"
            ]
          },
          "sourceCommand": {
            "type": "string"
          }
        }
      }
    ]
  }
  ```

  </details>

**Exit 11:** Runtime dependency missing (@aaac/runtime).

- **stderr:** format=`text`

**Exit 12:** LLM provider or adapter error.

- **stderr:** format=`text`

#### Extensions

```yaml
x-agent:
  dsl_task: explain-impact-result
  safeDryRunOption: show-prompt
  sideEffectNote: Makes network calls to the configured LLM provider when adapter is not mock. Filesystem write only when --output is specified.
  expectedDurationMs: 120000
  recommended_before_use:
    - Run with --show-prompt first to preview the prompt
  retryableExitCodes:
    - 1
    - 12
```

---

### propose-acceptance-criteria

LLM-based acceptance criteria proposal.

Analyzes design specs and proposes testable acceptance criteria.

**Usage:**

```
speckeeper propose-acceptance-criteria
```
```
speckeeper propose-acceptance-criteria FR-001 FR-002
```
```
speckeeper propose-acceptance-criteria --adapter gemini --show-prompt
```

#### Arguments

| Name | Required | Description |
|---|---|---|
| `specIds` *(variadic)* | No | Spec IDs to propose criteria for. Defaults to all specs if omitted. |

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |
| `--adapter` | -a | No |  | SDK adapter to use for LLM execution. |
| `--model` |  | No |  | LLM model override. |
| `--fail-on` |  | No | `"error"` | Minimum severity that causes a non-zero exit. |
| `--output` | -o | No |  | Write result to a file instead of stdout. |
| `--report-format` |  | No | `"json"` | Output format for the report. |
| `--log-file` | -l | No |  | Write agent progress log to this file path. |
| `--show-prompt` |  | No | `false` | Output the constructed prompt without calling the LLM API. |

#### Exit Codes

**Exit 0:** Proposal completed, no blocking findings.

- **stdout:** format=`{options.report-format}`


  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "description": "Proposed acceptance criteria for design specs.",
    "allOf": [
      {
        "type": "object",
        "description": "Top-level result from an agent audit. Canonical schema for agent interoperability across toolchains.",
        "required": [
          "summary",
          "riskLevel",
          "findings"
        ],
        "properties": {
          "summary": {
            "type": "string"
          },
          "riskLevel": {
            "type": "string",
            "enum": [
              "low",
              "medium",
              "high",
              "critical"
            ]
          },
          "findings": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A single finding from an agent audit or analysis.",
              "required": [
                "severity",
                "category",
                "message"
              ],
              "properties": {
                "id": {
                  "type": "string",
                  "description": "Unique finding identifier."
                },
                "severity": {
                  "type": "string",
                  "enum": [
                    "info",
                    "warning",
                    "error",
                    "critical"
                  ]
                },
                "category": {
                  "type": "string",
                  "description": "Finding category (e.g. verifiability, ambiguity, granularity)."
                },
                "target": {
                  "type": "string",
                  "description": "Target of the finding (spec ID, model type)."
                },
                "location": {
                  "type": "string",
                  "description": "Location within the target."
                },
                "message": {
                  "type": "string"
                },
                "recommendation": {
                  "type": "string"
                },
                "confidence": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1,
                  "description": "Confidence score (0-1) for LLM-generated findings."
                },
                "evidence": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "description": "Evidence supporting an agent finding.",
                    "required": [
                      "kind"
                    ],
                    "properties": {
                      "kind": {
                        "type": "string",
                        "enum": [
                          "file",
                          "command",
                          "schema",
                          "diff",
                          "stdout",
                          "stderr",
                          "text"
                        ]
                      },
                      "target": {
                        "type": "string",
                        "description": "Target identifier (file path, command ID, schema name)."
                      },
                      "location": {
                        "type": "string",
                        "description": "Location within the target (line number, JSON pointer)."
                      },
                      "excerpt": {
                        "type": "string",
                        "description": "Relevant excerpt from the target."
                      }
                    }
                  }
                },
                "details": {
                  "type": "object",
                  "additionalProperties": true
                }
              }
            }
          },
          "recommendedActions": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A recommended action from an agent audit.",
              "required": [
                "kind",
                "title"
              ],
              "properties": {
                "kind": {
                  "type": "string",
                  "enum": [
                    "run_command",
                    "edit_file",
                    "review",
                    "confirm",
                    "block",
                    "ignore"
                  ]
                },
                "title": {
                  "type": "string"
                },
                "command": {
                  "type": "string",
                  "description": "CLI command to run (for run_command kind)."
                },
                "target": {
                  "type": "string",
                  "description": "Target file or resource."
                },
                "rationale": {
                  "type": "string"
                }
              }
            }
          },
          "metadata": {
            "type": "object",
            "properties": {
              "tool": {
                "type": "string"
              },
              "command": {
                "type": "string"
              },
              "version": {
                "type": "string"
              },
              "generatedAt": {
                "type": "string"
              },
              "adapter": {
                "type": "string"
              },
              "model": {
                "type": "string"
              }
            }
          }
        }
      },
      {
        "type": "object",
        "required": [
          "criteriaProposals"
        ],
        "properties": {
          "criteriaProposals": {
            "type": "array",
            "items": {
              "type": "object",
              "required": [
                "specId",
                "criteria",
                "rationale"
              ],
              "properties": {
                "specId": {
                  "type": "string"
                },
                "criteria": {
                  "type": "array",
                  "items": {
                    "type": "string"
                  }
                },
                "rationale": {
                  "type": "string"
                }
              }
            }
          }
        }
      }
    ]
  }
  ```

  </details>

**Exit 1:** Unexpected error.

- **stderr:** format=`text`

**Exit 2:** Configuration or input error.

- **stderr:** format=`text`

**Exit 10:** Completed with blocking findings.

- **stdout:** format=`{options.report-format}`


  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "description": "Proposed acceptance criteria for design specs.",
    "allOf": [
      {
        "type": "object",
        "description": "Top-level result from an agent audit. Canonical schema for agent interoperability across toolchains.",
        "required": [
          "summary",
          "riskLevel",
          "findings"
        ],
        "properties": {
          "summary": {
            "type": "string"
          },
          "riskLevel": {
            "type": "string",
            "enum": [
              "low",
              "medium",
              "high",
              "critical"
            ]
          },
          "findings": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A single finding from an agent audit or analysis.",
              "required": [
                "severity",
                "category",
                "message"
              ],
              "properties": {
                "id": {
                  "type": "string",
                  "description": "Unique finding identifier."
                },
                "severity": {
                  "type": "string",
                  "enum": [
                    "info",
                    "warning",
                    "error",
                    "critical"
                  ]
                },
                "category": {
                  "type": "string",
                  "description": "Finding category (e.g. verifiability, ambiguity, granularity)."
                },
                "target": {
                  "type": "string",
                  "description": "Target of the finding (spec ID, model type)."
                },
                "location": {
                  "type": "string",
                  "description": "Location within the target."
                },
                "message": {
                  "type": "string"
                },
                "recommendation": {
                  "type": "string"
                },
                "confidence": {
                  "type": "number",
                  "minimum": 0,
                  "maximum": 1,
                  "description": "Confidence score (0-1) for LLM-generated findings."
                },
                "evidence": {
                  "type": "array",
                  "items": {
                    "type": "object",
                    "description": "Evidence supporting an agent finding.",
                    "required": [
                      "kind"
                    ],
                    "properties": {
                      "kind": {
                        "type": "string",
                        "enum": [
                          "file",
                          "command",
                          "schema",
                          "diff",
                          "stdout",
                          "stderr",
                          "text"
                        ]
                      },
                      "target": {
                        "type": "string",
                        "description": "Target identifier (file path, command ID, schema name)."
                      },
                      "location": {
                        "type": "string",
                        "description": "Location within the target (line number, JSON pointer)."
                      },
                      "excerpt": {
                        "type": "string",
                        "description": "Relevant excerpt from the target."
                      }
                    }
                  }
                },
                "details": {
                  "type": "object",
                  "additionalProperties": true
                }
              }
            }
          },
          "recommendedActions": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "A recommended action from an agent audit.",
              "required": [
                "kind",
                "title"
              ],
              "properties": {
                "kind": {
                  "type": "string",
                  "enum": [
                    "run_command",
                    "edit_file",
                    "review",
                    "confirm",
                    "block",
                    "ignore"
                  ]
                },
                "title": {
                  "type": "string"
                },
                "command": {
                  "type": "string",
                  "description": "CLI command to run (for run_command kind)."
                },
                "target": {
                  "type": "string",
                  "description": "Target file or resource."
                },
                "rationale": {
                  "type": "string"
                }
              }
            }
          },
          "metadata": {
            "type": "object",
            "properties": {
              "tool": {
                "type": "string"
              },
              "command": {
                "type": "string"
              },
              "version": {
                "type": "string"
              },
              "generatedAt": {
                "type": "string"
              },
              "adapter": {
                "type": "string"
              },
              "model": {
                "type": "string"
              }
            }
          }
        }
      },
      {
        "type": "object",
        "required": [
          "criteriaProposals"
        ],
        "properties": {
          "criteriaProposals": {
            "type": "array",
            "items": {
              "type": "object",
              "required": [
                "specId",
                "criteria",
                "rationale"
              ],
              "properties": {
                "specId": {
                  "type": "string"
                },
                "criteria": {
                  "type": "array",
                  "items": {
                    "type": "string"
                  }
                },
                "rationale": {
                  "type": "string"
                }
              }
            }
          }
        }
      }
    ]
  }
  ```

  </details>

**Exit 11:** Runtime dependency missing (@aaac/runtime).

- **stderr:** format=`text`

**Exit 12:** LLM provider or adapter error.

- **stderr:** format=`text`

#### Extensions

```yaml
x-agent:
  dsl_task: propose-acceptance-criteria
  safeDryRunOption: show-prompt
  sideEffectNote: Makes network calls to the configured LLM provider when adapter is not mock. Filesystem write only when --output is specified.
  expectedDurationMs: 120000
  recommended_before_use:
    - Run with --show-prompt first to preview the prompt
  retryableExitCodes:
    - 1
    - 12
```

---

### review

Judge declared review checks per target with an LLM and record the judgments.

Runs the review checks declared in the config (review.checks) and in models (reviewChecks). Each target's packet is hashed; only targets whose record is missing or stale are judged. Records are written to review/<check>/<target>.yaml and checked by lint (REVIEW-001 to REVIEW-004). When no LLM credentials are available the run is skipped.

**Usage:**

```
speckeeper review
```
```
speckeeper review --dry-run
```
```
speckeeper review --check req-verifiability --target REQ-012 --force
```
```
speckeeper review --emit review-packets
```
```
speckeeper review --prune
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |
| `--check` |  | No |  | Judge only these checks (repeatable). |
| `--target` |  | No |  | Judge only these targets (repeatable). |
| `--adapter` |  | No |  | SDK adapter to use for LLM execution (default from review.adapter, else claude). |
| `--model` |  | No |  | LLM model override. |
| `--concurrency` |  | No | `2` | Number of targets judged in parallel. |
| `--force` |  | No | `false` | Judge every selected target, fresh or not. |
| `--dry-run` |  | No | `false` | List the targets to judge and to skip with the reasons, and the estimated token usage, without calling the LLM. With --prune, list the records that would be removed. |
| `--show-packet` |  | No | `false` | Print the packets of the selected targets without calling the LLM. |
| `--require-judge` |  | No | `false` | Exit 14 instead of skipping when no LLM credentials are available. |
| `--allow-api-key` |  | No | `false` | Allow API-key billing for this run even when review.allowApiKey is false. |
| `--max-targets` |  | No |  | Judge at most this many targets in this run. |
| `--prune` |  | No | `false` | Remove records whose check is no longer declared or whose target is no longer selected. Other files under the review directory are kept. |
| `--emit` |  | No |  | Write the packets of the targets to judge into this directory instead of calling the LLM. |
| `--format` | -f | No | `"text"` | Output format: text, json. |

#### Exit Codes

**Exit 0:** Review completed, or skipped because no LLM credentials are available. Findings do not change the exit code; lint gates them.

- **stdout:** format=`{options.format}`

**Exit 1:** Configuration error, or a target whose output stayed invalid after one correction.

- **stderr:** format=`text`

**Exit 11:** Runtime dependency missing (@aaac/runtime).

- **stderr:** format=`text`

**Exit 12:** LLM provider or adapter error, including usage limits; records already written are kept.

- **stderr:** format=`text`

**Exit 13:** An API key would be used while review.allowApiKey is false.

- **stderr:** format=`text`

**Exit 14:** --require-judge was given and no LLM credentials are available.

- **stderr:** format=`text`

#### Extensions

```yaml
x-agent:
  safeDryRunOption: dry-run
  sideEffectNote: Makes network calls to the configured LLM provider when adapter is not mock, and writes records under the review directory.
  retryableExitCodes:
    - 12
```

---

### review.ingest

Record externally produced review results whose packet hash is current.

Reads <dir>/<check>/<target>.result.yaml written for packets from review --emit, validates each against the check's output schema, and records it when its packet hash equals the current one. Results for a different packet hash are rejected.

**Usage:**

```
speckeeper review ingest review-packets
```

#### Arguments

| Name | Required | Description |
|---|---|---|
| `dir` | Yes | Directory holding the results. |

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |

#### Exit Codes

**Exit 0:** Every result was recorded.

- **stdout:** format=`text`

**Exit 1:** A result was rejected (schema mismatch or a packet hash that is not current), or a configuration error.

- **stderr:** format=`text`

---

### review.rebaseline

Accept stale records as current without calling the LLM.

For targets whose record is stale because an input changed in a way that cannot affect the verdict, replaces the record's packet hash and input hashes with the current ones and keeps its findings. The reason, the changed inputs, and the git HEAD are appended to the record.

**Usage:**

```
speckeeper review rebaseline --reason "fix a typo in the prompt" --check req-verifiability
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--config` | -c | No |  | Path to config file. |
| `--reason` |  | Yes |  | Why the change cannot affect the verdict (recorded). |
| `--check` |  | No |  | Rebaseline only these checks (repeatable). |
| `--target` |  | No |  | Rebaseline only these targets (repeatable). |
| `--dry-run` |  | No | `false` | List the targets to rebaseline and their changed inputs without writing. |

#### Exit Codes

**Exit 0:** Rebaseline completed.

- **stdout:** format=`text`

**Exit 1:** Configuration error.

- **stderr:** format=`text`

---

### agents

Output the full resolved agent DSL as structured data.

Outputs the complete resolved agent-contracts DSL (agents, tasks, workflows, handoff_types) embedded in this CLI binary. Useful for debugging, external tooling integration, and DSL inspection.

**Usage:**

```
speckeeper agents [--format]
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--format` | -F | No | `"yaml"` | Output format. |

#### Exit Codes

**Exit 0:** DSL output successfully.

- **stdout:** format=`text`

**Exit 1:** Failed to load embedded DSL.

- **stderr:** format=`text`

#### Extensions

```yaml
x-agent:
  riskLevel: low
  requiresConfirmation: false
  idempotent: true
  sideEffects:

```

---

### ssot.compile-behaviors

契約から指定言語の型と検査コードを生成する。

**Usage:**

```
speckeeper ssot compile-behaviors --out generated --validators
```
```
speckeeper ssot compile-behaviors --lang python --out generated
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--root` | -r | No | `"."` | ssot.config.yaml のあるルート。 |
| `--out` |  | No |  | 出力ディレクトリ。JavaScript 以外、または契約を指定した場合は必須。 |
| `--lang` |  | No | `"javascript"` | 生成する言語。 |
| `--package` |  | No |  | Go の import path、Rust の module path、PHP の名前空間。 |
| `--leaf-import` |  | No |  | 利用者の Leaf 実装の場所。 |
| `--contract` | -c | No |  | 生成対象の契約。 |
| `--validators` |  | No | `false` | JavaScript の検査関数も生成する。 |
| `--documents` |  | No | `false` | 解決済みの文書を含める。 |
| `--embed` |  | No |  | 文書として組み込むファイル。 |
| `--embed-text` |  | No |  | テキストとして組み込むファイル。 |
| `--check` |  | No | `false` | 書き込まずに生成結果との違いを調べる。 |

#### Exit Codes

**Exit 0:** 生成完了または差分なし。

- **stdout:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `files` | `object[]` | Yes |  |
  | `files[].path` | `string` | Yes |  |
  | `files[].status` | `"written" \| "unchanged" \| "drift" \| "removed" \| "skipped"` | Yes | unchanged: the file exists with the generated content, or exists and a binding with ifExists: keep keeps it. removed: the file of a binding with skipEmpty was deleted because the rendered content is empty (a check reports drift instead). skipped: the rendered content of a binding with skipEmpty is empty and no file exists, so none is made (also with --check and --content). |
  | `files[].content` | `string` | No | With generate --content: the generated content of the file (absent for a file that a binding with skipEmpty does not make). |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "files"
    ],
    "properties": {
      "files": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "path",
            "status"
          ],
          "properties": {
            "path": {
              "type": "string"
            },
            "status": {
              "type": "string",
              "enum": [
                "written",
                "unchanged",
                "drift",
                "removed",
                "skipped"
              ],
              "description": "unchanged: the file exists with the generated content, or exists and a binding with ifExists: keep keeps it. removed: the file of a binding with skipEmpty was deleted because the rendered content is empty (a check reports drift instead). skipped: the rendered content of a binding with skipEmpty is empty and no file exists, so none is made (also with --check and --content)."
            },
            "content": {
              "type": "string",
              "description": "With generate --content: the generated content of the file (absent for a file that a binding with skipEmpty does not make)."
            }
          }
        }
      }
    }
  }
  ```

  </details>

**Exit 1:** 検査時に差分または不足を検出。

- **stdout:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `files` | `object[]` | Yes |  |
  | `files[].path` | `string` | Yes |  |
  | `files[].status` | `"written" \| "unchanged" \| "drift" \| "removed" \| "skipped"` | Yes | unchanged: the file exists with the generated content, or exists and a binding with ifExists: keep keeps it. removed: the file of a binding with skipEmpty was deleted because the rendered content is empty (a check reports drift instead). skipped: the rendered content of a binding with skipEmpty is empty and no file exists, so none is made (also with --check and --content). |
  | `files[].content` | `string` | No | With generate --content: the generated content of the file (absent for a file that a binding with skipEmpty does not make). |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "files"
    ],
    "properties": {
      "files": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "path",
            "status"
          ],
          "properties": {
            "path": {
              "type": "string"
            },
            "status": {
              "type": "string",
              "enum": [
                "written",
                "unchanged",
                "drift",
                "removed",
                "skipped"
              ],
              "description": "unchanged: the file exists with the generated content, or exists and a binding with ifExists: keep keeps it. removed: the file of a binding with skipEmpty was deleted because the rendered content is empty (a check reports drift instead). skipped: the rendered content of a binding with skipEmpty is empty and no file exists, so none is made (also with --check and --content)."
            },
            "content": {
              "type": "string",
              "description": "With generate --content: the generated content of the file (absent for a file that a binding with skipEmpty does not make)."
            }
          }
        }
      }
    }
  }
  ```

  </details>

**Exit 2:** 入力または解決のエラー。

- **stderr:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `errors` | `object[]` | Yes |  |
  | `errors[].code` | `string` | Yes |  |
  | `errors[].message` | `string` | Yes |  |
  | `errors[].path` | `string` | No | File path or JSON Pointer that locates the error. |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "errors"
    ],
    "properties": {
      "errors": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "code",
            "message"
          ],
          "properties": {
            "code": {
              "type": "string"
            },
            "message": {
              "type": "string"
            },
            "path": {
              "type": "string",
              "description": "File path or JSON Pointer that locates the error."
            }
          }
        }
      }
    }
  }
  ```

  </details>

---

### ssot.resolve

Print the resolved Contract (inheritance expanded) of one Contract, or the composed documents of one Instance file.

With --contract: reads the Contracts under the root directory, resolves the inheritance chain of the given Contract, and prints the resolved Contract as JSON. A violation of the inheritance rules is a resolution error. With --instance: reads ssot.config.yaml, composes the documents of the Instance file (extends, merge operators, $clone and vars of the compose of its binding; docs/composition.md) and prints them as JSON, the files they were composed from included. Exactly one of --contract and --instance is given.

**Usage:**

```
speckeeper ssot resolve --contract management.objective
```
```
speckeeper ssot resolve --contract foo.openapi@1.0.0 --root ./contracts
```
```
speckeeper ssot resolve --instance agents/agent-contracts.yaml
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--root` | -r | No | `"."` | Directory that holds the Contract and Instance files. |
| `--contract` | -c | No |  | Contract to resolve, as <id> or <id>@<version>. Exclusive with --instance. |
| `--instance` |  | No |  | Instance file to compose: a path relative to the root directory of a file that a binding of ssot.config.yaml selects. Exclusive with --contract. |

#### Constraints

| Rule | Members |
|---|---|
| Mutually exclusive | `contract`, `instance` |
| Required one of | `contract`, `instance` |

#### Exit Codes

**Exit 0:** The Contract was resolved (--contract), or the documents of the Instance file were composed (--instance).

- **stdout:** format=`json`


  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "oneOf": [
      {
        "type": "object",
        "required": [
          "id",
          "version",
          "typeName",
          "identity",
          "digest",
          "abstract",
          "extends",
          "schema",
          "relations",
          "inverseRelations",
          "behaviors",
          "lineage"
        ],
        "properties": {
          "id": {
            "type": "string"
          },
          "version": {
            "type": "string"
          },
          "typeName": {
            "type": "string"
          },
          "identity": {
            "type": "string",
            "description": "JSON Pointer to the member of an Instance that holds its ID (default /id). Inherited; a child cannot change it."
          },
          "digest": {
            "type": "string",
            "description": "sha256:<hex> of the canonical JSON of the Contract document."
          },
          "abstract": {
            "type": "boolean",
            "description": "Derived: true when a Behavior of the resolved Contract is still abstract (unimplemented). Such a Contract cannot have Instances (spec-draft 5.4)."
          },
          "extends": {
            "type": "array",
            "description": "Ancestors, nearest parent first.",
            "items": {
              "type": "object",
              "required": [
                "id",
                "version"
              ],
              "properties": {
                "id": {
                  "type": "string"
                },
                "version": {
                  "type": "string"
                },
                "digest": {
                  "type": "string",
                  "description": "sha256:<hex> of the canonical JSON of the Contract document (docs/inheritance.md)."
                }
              }
            }
          },
          "schema": {
            "type": "object",
            "description": "Resolved JSON Schema (Draft 2020-12) with the inheritance expanded and every local $ref inlined."
          },
          "relations": {
            "type": "object",
            "additionalProperties": {
              "type": "object",
              "required": [
                "cardinality"
              ],
              "properties": {
                "target": {
                  "type": "string",
                  "description": "The Contract of the referenced Instances. Absent for format pointer."
                },
                "via": {
                  "type": "string",
                  "description": "JSON Pointer, with * and ** tokens, to the value that holds the reference, relative to the Instance (docs/relations.md). Absent with all."
                },
                "cardinality": {
                  "type": "string",
                  "enum": [
                    "one",
                    "many"
                  ]
                },
                "key": {
                  "type": "boolean",
                  "description": "The reference is the name of the member that holds the value at via."
                },
                "optional": {
                  "type": "boolean",
                  "description": "A missing value is no reference (cardinality one only)."
                },
                "all": {
                  "type": "boolean",
                  "description": "Instead of via: every Instance of target (and of the Contracts below it) in the scope of the Instance is a reference (cardinality many only)."
                },
                "closure": {
                  "type": "boolean",
                  "description": "The references at via are followed transitively: every Instance reached is a reference once (cardinality many only)."
                },
                "id": {
                  "type": "object",
                  "description": "The ID of the referenced Instance is the group group of the regular expression pattern (unicode mode) over the reference.",
                  "required": [
                    "pattern",
                    "group"
                  ],
                  "properties": {
                    "pattern": {
                      "type": "string"
                    },
                    "group": {
                      "type": "integer"
                    }
                  }
                },
                "when": {
                  "type": "object",
                  "description": "The Relation is resolved only when the Instance, its document and the value at via satisfy these JSON Schemas.",
                  "properties": {
                    "instance": {
                      "type": [
                        "object",
                        "boolean"
                      ]
                    },
                    "document": {
                      "type": [
                        "object",
                        "boolean"
                      ]
                    },
                    "value": {
                      "type": [
                        "object",
                        "boolean"
                      ]
                    }
                  }
                },
                "from": {
                  "type": "string",
                  "enum": [
                    "instance",
                    "document"
                  ],
                  "description": "Where via starts: the Instance (default), or the top of the composed document that holds the Instance."
                },
                "format": {
                  "type": "string",
                  "enum": [
                    "pointer",
                    "text"
                  ],
                  "description": "pointer: the reference is a JSON Pointer to a value, not the ID of an Instance. text: the reference is the path or a glob of files."
                },
                "base": {
                  "type": "string",
                  "enum": [
                    "file",
                    "root"
                  ],
                  "description": "Only with format text: a relative reference starts from the directory of the file of the Instance (file, the default) or from the root directory."
                },
                "match": {
                  "type": "string",
                  "enum": [
                    "file"
                  ],
                  "description": "The reference is the path of a file (relative to the directory of the file of the Instance, or absolute), and names the Instance of target that is the whole document of that file in the same run."
                },
                "contract": {
                  "type": "string",
                  "description": "Only with format pointer: the Contract (<id>[@<version>]) that the referenced value must satisfy."
                },
                "with": {
                  "type": "array",
                  "items": {
                    "type": "string"
                  },
                  "description": "The operation Behaviors of the referenced Contract whose output is given to the Behaviors as a member of each referenced value of the same name."
                },
                "code": {
                  "type": "string",
                  "description": "The code of a violation of the Relation."
                },
                "message": {
                  "type": "string",
                  "description": "Template of the reason of a violation of the Relation."
                },
                "severity": {
                  "type": "string",
                  "enum": [
                    "error",
                    "warning",
                    "info",
                    "none"
                  ],
                  "description": "How serious an unresolved reference is: error when absent; none reports nothing."
                }
              }
            }
          },
          "inverseRelations": {
            "type": "object",
            "additionalProperties": {
              "type": "object",
              "required": [
                "source",
                "relation"
              ],
              "properties": {
                "source": {
                  "type": "string"
                },
                "relation": {
                  "type": "string"
                }
              }
            }
          },
          "behaviors": {
            "type": "array",
            "description": "The effective Behaviors, ordered by the first definition in the chain (root ancestor first). Every definition an entry overrides is in overridden.",
            "items": {
              "type": "object",
              "required": [
                "name",
                "kind",
                "description",
                "definedIn",
                "overridden"
              ],
              "properties": {
                "name": {
                  "type": "string"
                },
                "kind": {
                  "type": "string",
                  "enum": [
                    "invariant",
                    "operation"
                  ]
                },
                "description": {
                  "type": "string"
                },
                "modifiers": {
                  "type": "array",
                  "items": {
                    "type": "string",
                    "enum": [
                      "abstract",
                      "final",
                      "override"
                    ]
                  }
                },
                "severity": {
                  "type": "string",
                  "enum": [
                    "error",
                    "warning",
                    "info"
                  ],
                  "description": "How serious a violation is, in the order error > warning > info. Only error (and warning with --strict) fails validate."
                },
                "definedIn": {
                  "type": "object",
                  "required": [
                    "id",
                    "version"
                  ],
                  "properties": {
                    "id": {
                      "type": "string"
                    },
                    "version": {
                      "type": "string"
                    },
                    "digest": {
                      "type": "string",
                      "description": "sha256:<hex> of the canonical JSON of the Contract document (docs/inheritance.md)."
                    }
                  }
                },
                "source": {
                  "type": "string",
                  "description": "Behavior source (TypeScript). For an abstract Behavior it is a declaration without a body."
                },
                "sourceRef": {
                  "type": "string",
                  "description": "Reference to an external .ts file, <path>#<Class>.<method>. It is not expanded by the resolution."
                },
                "output": {
                  "type": "object",
                  "description": "Only an operation: the references in its output that generate replaces (docs/render.md), as the nearest definition of the chain that declares them writes them.",
                  "additionalProperties": {
                    "description": "How generate replaces the value at a position of the output of an operation before the output becomes the input of a Renderer (docs/render.md). instance: the ID at the position names an Instance of the Contract in the scope of the Instance, and the position becomes its value as its document holds it (without the members that its binding adds), with the members of add (templates of {n}, {file} and {id}) after its members; null stays null. document: the whole document that holds the Instance; with override, the document with the members of the output at the position (an object) laid over it in their places (null removes a member, a member that the output does not have stays, a new member follows the members of the document). entries: the array of { key, value } becomes an object with the members in the order of the array. relation: the values of the Instances that the Relation references (at: the value at that JSON Pointer in each); an array for cardinality many.",
                    "oneOf": [
                      {
                        "type": "object",
                        "required": [
                          "instance"
                        ],
                        "additionalProperties": false,
                        "properties": {
                          "instance": {
                            "type": "string"
                          },
                          "add": {
                            "type": "object",
                            "additionalProperties": {
                              "type": "string"
                            }
                          }
                        }
                      },
                      {
                        "type": "object",
                        "required": [
                          "document"
                        ],
                        "additionalProperties": false,
                        "properties": {
                          "document": {
                            "type": "boolean",
                            "enum": [
                              true
                            ]
                          },
                          "override": {
                            "type": "boolean",
                            "enum": [
                              true
                            ]
                          }
                        }
                      },
                      {
                        "type": "object",
                        "required": [
                          "entries"
                        ],
                        "additionalProperties": false,
                        "properties": {
                          "entries": {
                            "type": "boolean",
                            "enum": [
                              true
                            ]
                          }
                        }
                      },
                      {
                        "type": "object",
                        "required": [
                          "relation"
                        ],
                        "additionalProperties": false,
                        "properties": {
                          "relation": {
                            "type": "string"
                          },
                          "at": {
                            "type": "string"
                          }
                        }
                      }
                    ]
                  }
                },
                "overridden": {
                  "type": "array",
                  "description": "Definitions overridden by this one, nearest parent first. For an invariant, this definition and every non-abstract definition in overridden are executed (their conjunction).",
                  "items": {
                    "type": "object",
                    "required": [
                      "definedIn"
                    ],
                    "description": "One definition of a Behavior as written in one Contract of the inheritance chain. Exactly one of source and sourceRef is present.",
                    "properties": {
                      "modifiers": {
                        "type": "array",
                        "items": {
                          "type": "string",
                          "enum": [
                            "abstract",
                            "final",
                            "override"
                          ]
                        }
                      },
                      "severity": {
                        "type": "string",
                        "enum": [
                          "error",
                          "warning",
                          "info"
                        ],
                        "description": "How serious a violation is, in the order error > warning > info. Only error (and warning with --strict) fails validate."
                      },
                      "definedIn": {
                        "type": "object",
                        "required": [
                          "id",
                          "version"
                        ],
                        "properties": {
                          "id": {
                            "type": "string"
                          },
                          "version": {
                            "type": "string"
                          },
                          "digest": {
                            "type": "string",
                            "description": "sha256:<hex> of the canonical JSON of the Contract document (docs/inheritance.md)."
                          }
                        }
                      },
                      "source": {
                        "type": "string",
                        "description": "Behavior source (TypeScript). For an abstract Behavior it is a declaration without a body."
                      },
                      "sourceRef": {
                        "type": "string",
                        "description": "Reference to an external .ts file, <path>#<Class>.<method>. It is not expanded by the resolution."
                      },
                      "output": {
                        "type": "object",
                        "description": "Only an operation: JSON Pointer pattern of a position in its output to the reference that generate replaces there (docs/render.md).",
                        "additionalProperties": {
                          "description": "How generate replaces the value at a position of the output of an operation before the output becomes the input of a Renderer (docs/render.md). instance: the ID at the position names an Instance of the Contract in the scope of the Instance, and the position becomes its value as its document holds it (without the members that its binding adds), with the members of add (templates of {n}, {file} and {id}) after its members; null stays null. document: the whole document that holds the Instance; with override, the document with the members of the output at the position (an object) laid over it in their places (null removes a member, a member that the output does not have stays, a new member follows the members of the document). entries: the array of { key, value } becomes an object with the members in the order of the array. relation: the values of the Instances that the Relation references (at: the value at that JSON Pointer in each); an array for cardinality many.",
                          "oneOf": [
                            {
                              "type": "object",
                              "required": [
                                "instance"
                              ],
                              "additionalProperties": false,
                              "properties": {
                                "instance": {
                                  "type": "string"
                                },
                                "add": {
                                  "type": "object",
                                  "additionalProperties": {
                                    "type": "string"
                                  }
                                }
                              }
                            },
                            {
                              "type": "object",
                              "required": [
                                "document"
                              ],
                              "additionalProperties": false,
                              "properties": {
                                "document": {
                                  "type": "boolean",
                                  "enum": [
                                    true
                                  ]
                                },
                                "override": {
                                  "type": "boolean",
                                  "enum": [
                                    true
                                  ]
                                }
                              }
                            },
                            {
                              "type": "object",
                              "required": [
                                "entries"
                              ],
                              "additionalProperties": false,
                              "properties": {
                                "entries": {
                                  "type": "boolean",
                                  "enum": [
                                    true
                                  ]
                                }
                              }
                            },
                            {
                              "type": "object",
                              "required": [
                                "relation"
                              ],
                              "additionalProperties": false,
                              "properties": {
                                "relation": {
                                  "type": "string"
                                },
                                "at": {
                                  "type": "string"
                                }
                              }
                            }
                          ]
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          "lineage": {
            "type": "array",
            "description": "The Contract documents as written (the difference definitions), this Contract first, then its ancestors nearest parent first.",
            "items": {
              "type": "object",
              "required": [
                "id",
                "version",
                "digest",
                "file",
                "document"
              ],
              "properties": {
                "id": {
                  "type": "string"
                },
                "version": {
                  "type": "string"
                },
                "digest": {
                  "type": "string"
                },
                "file": {
                  "type": "string",
                  "description": "Path of the Contract file relative to the root directory."
                },
                "extends": {
                  "type": "object",
                  "required": [
                    "id",
                    "version"
                  ],
                  "properties": {
                    "id": {
                      "type": "string"
                    },
                    "version": {
                      "type": "string"
                    },
                    "digest": {
                      "type": "string",
                      "description": "sha256:<hex> of the canonical JSON of the Contract document (docs/inheritance.md)."
                    }
                  }
                },
                "document": {
                  "type": "object",
                  "description": "The Contract document as written."
                }
              }
            }
          }
        }
      },
      {
        "type": "object",
        "required": [
          "file",
          "documents"
        ],
        "description": "The documents of one Instance file after composition (docs/composition.md).",
        "properties": {
          "file": {
            "type": "string",
            "description": "Path of the Instance file relative to the root directory."
          },
          "documents": {
            "type": "array",
            "items": {
              "type": "object",
              "required": [
                "location",
                "bases",
                "value"
              ],
              "properties": {
                "location": {
                  "type": "string",
                  "description": "The file path; <path>[<n>] for the n-th (from 0) document of a file that holds several."
                },
                "bases": {
                  "type": "array",
                  "description": "The files the document was composed from through extends, ancestors before the file that names them.",
                  "items": {
                    "type": "string"
                  }
                },
                "value": {
                  "type": "object",
                  "description": "The composed Instance (what validate checks and generate reads)."
                }
              }
            }
          }
        }
      }
    ]
  }
  ```

  </details>

**Exit 2:** Input error or resolution error (unreadable file, duplicate YAML key, unknown Contract, inheritance rule violation). For --instance: usage (neither or both of --contract and --instance), instance-not-bound (no binding selects the file), and the composition errors of docs/composition.md: extends-format, extends-unresolved, extends-outside-root, extends-cycle, operator-conflict, operator-value, operator-target-missing, operator-without-extends, clone-format, clone-source-missing, clone-cycle, variable-undefined, inherit-cycle.

- **stderr:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `errors` | `object[]` | Yes |  |
  | `errors[].code` | `string` | Yes |  |
  | `errors[].message` | `string` | Yes |  |
  | `errors[].path` | `string` | No | File path or JSON Pointer that locates the error. |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "errors"
    ],
    "properties": {
      "errors": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "code",
            "message"
          ],
          "properties": {
            "code": {
              "type": "string"
            },
            "message": {
              "type": "string"
            },
            "path": {
              "type": "string",
              "description": "File path or JSON Pointer that locates the error."
            }
          }
        }
      }
    }
  }
  ```

  </details>

---

### ssot.validate

Validate every Instance against its resolved Schema and all invariants.

Reads ssot.config.yaml in the root directory (components.schemas.Config), binds the Instance files to their Contracts, and validates each Instance against the resolved Schema of its Contract. An Instance is a document, or with the select of its binding a value in a document (docs/config.md). An Instance without an ID, or with an ID that another Instance of the same family of Contracts has, is a violation. The Relations of each Instance that satisfies its Schema are resolved (docs/relations.md): a Relation that cannot be given to the Behaviors (a reference names no Instance, or the referenced or referring Instance violates its Schema) is a violation (kind relation). The invariants of the whole lineage are then run for each such Instance (kind invariant), with the resolved Relation arguments and the Leaf modules of leaves; an invariant that needs a Relation that did not resolve is not run. Every violation has a severity (docs/severity.md): the one of the invariant, and error for the violations that are not of an invariant. Prints a report as JSON. The exit code is 1 when a violation of severity error was found, or, with --strict, a violation of severity warning; a violation of severity info is reported and does not change the exit code.

**Usage:**

```
speckeeper ssot validate
```
```
speckeeper ssot validate --contract foo.log.contracts.spec.requirement
```
```
speckeeper ssot validate --strict
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--root` | -r | No | `"."` | Directory that holds the Contract and Instance files. |
| `--contract` | -c | No |  | Restrict validation to the Instances of this Contract and its descendants (<id> or <id>@<version>). |
| `--strict` |  | No | `false` | Make a violation of severity warning fail the run (exit code 1) as an error does. |

#### Exit Codes

**Exit 0:** No violation that fails the run was found (there may be violations of severity info, and of severity warning without --strict).

- **stdout:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `valid` | `boolean` | Yes | False exactly when the exit code is 1: a violation of severity error exists, or, with --strict, one of severity warning. |
  | `summary` | `object` | Yes |  |
  | `summary.errors` | `integer (min: 0)` | Yes | Number of violations of severity error. |
  | `summary.warnings` | `integer (min: 0)` | Yes | Number of violations of severity warning. |
  | `summary.infos` | `integer (min: 0)` | Yes | Number of violations of severity info. |
  | `summary.instances` | `integer (min: 0)` | Yes |  |
  | `summary.schemaViolations` | `integer (min: 0)` | Yes |  |
  | `summary.identityViolations` | `integer (min: 0)` | Yes |  |
  | `summary.relationViolations` | `integer (min: 0)` | Yes |  |
  | `summary.invariantViolations` | `integer (min: 0)` | Yes |  |
  | `violations` | `object[]` | Yes |  |
  | `violations[].severity` | `"error" \| "warning" \| "info"` | Yes | How serious a violation is, in the order error > warning > info. Only error (and warning with --strict) fails validate. |
  | `violations[].contract` | `string` | Yes | Contract of the Instance as <id>@<version>. |
  | `violations[].instance` | `string` | Yes | ID of the Instance (the value at the identity of its Contract). When the Instance has no ID, its file location. |
  | `violations[].file` | `string` | Yes | Path of the Instance file relative to the root directory; <path>[<n>] for the n-th (from 0) document of a file that holds several. |
  | `violations[].kind` | `"schema" \| "identity" \| "relation" \| "invariant" \| "composition"` | Yes | schema: the Instance violates the resolved Schema. identity: the Instance has no ID or its ID is not unique. relation: a reference of a Relation names no Instance or an Instance that violates its Schema, or a referring Instance of an inverse Relation violates its Schema. invariant: an invariant is violated. composition: a finding of the composition of the document of the Instance (compose.rename and compose.overlay, docs/composition.md). |
  | `violations[].code` | `string` | No | The code the Contract declares for the violation (the code of a Relation, of an invariant or of x-ssot-violation; the code of compose.rename or compose.overlay for kind composition). Absent when none is declared. |
  | `violations[].keyword` | `string` | No | The keyword of the JSON Schema that failed (kind is schema), such as false, required or enum. |
  | `violations[].behavior` | `string` | No | Name of the violated invariant (kind is invariant). |
  | `violations[].relation` | `string` | No | Name of the Relation that cannot be given to the Behaviors (kind is relation). |
  | `violations[].path` | `string` | No | JSON Pointer into the document that holds the Instance, for an element Instance (docs/config.md) from the position of the element (kind is schema, or identity for a missing or invalid ID, or relation for the reference that cannot be resolved; absent for an inverse Relation, and for an invariant of a document Instance; for an invariant of an element Instance it is the position of the element). |
  | `violations[].origin` | `object` | No | Where the value at path was written, when that is not the position path of the Instance file: the value of a composed Instance (docs/composition.md) came from a base file or from another position. The value at the longest prefix of path that the Instance has. |
  | `violations[].origin.file` | `string` | Yes | Path of the file that holds the value, relative to the root directory; <path>[<n>] for the n-th (from 0) document of a file that holds several, when the value is one that the Instance file itself wrote. |
  | `violations[].origin.path` | `string` | Yes | JSON Pointer to the value in that file. |
  | `violations[].reason` | `string` | Yes |  |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "valid",
      "summary",
      "violations"
    ],
    "properties": {
      "valid": {
        "type": "boolean",
        "description": "False exactly when the exit code is 1: a violation of severity error exists, or, with --strict, one of severity warning."
      },
      "summary": {
        "type": "object",
        "required": [
          "instances",
          "schemaViolations",
          "identityViolations",
          "relationViolations",
          "invariantViolations",
          "errors",
          "warnings",
          "infos"
        ],
        "properties": {
          "errors": {
            "type": "integer",
            "minimum": 0,
            "description": "Number of violations of severity error."
          },
          "warnings": {
            "type": "integer",
            "minimum": 0,
            "description": "Number of violations of severity warning."
          },
          "infos": {
            "type": "integer",
            "minimum": 0,
            "description": "Number of violations of severity info."
          },
          "instances": {
            "type": "integer",
            "minimum": 0
          },
          "schemaViolations": {
            "type": "integer",
            "minimum": 0
          },
          "identityViolations": {
            "type": "integer",
            "minimum": 0
          },
          "relationViolations": {
            "type": "integer",
            "minimum": 0
          },
          "invariantViolations": {
            "type": "integer",
            "minimum": 0
          }
        }
      },
      "violations": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "contract",
            "instance",
            "file",
            "kind",
            "severity",
            "reason"
          ],
          "properties": {
            "severity": {
              "type": "string",
              "enum": [
                "error",
                "warning",
                "info"
              ],
              "description": "How serious a violation is, in the order error > warning > info. Only error (and warning with --strict) fails validate."
            },
            "contract": {
              "type": "string",
              "description": "Contract of the Instance as <id>@<version>."
            },
            "instance": {
              "type": "string",
              "description": "ID of the Instance (the value at the identity of its Contract). When the Instance has no ID, its file location."
            },
            "file": {
              "type": "string",
              "description": "Path of the Instance file relative to the root directory; <path>[<n>] for the n-th (from 0) document of a file that holds several."
            },
            "kind": {
              "type": "string",
              "enum": [
                "schema",
                "identity",
                "relation",
                "invariant",
                "composition"
              ],
              "description": "schema: the Instance violates the resolved Schema. identity: the Instance has no ID or its ID is not unique. relation: a reference of a Relation names no Instance or an Instance that violates its Schema, or a referring Instance of an inverse Relation violates its Schema. invariant: an invariant is violated. composition: a finding of the composition of the document of the Instance (compose.rename and compose.overlay, docs/composition.md)."
            },
            "code": {
              "type": "string",
              "description": "The code the Contract declares for the violation (the code of a Relation, of an invariant or of x-ssot-violation; the code of compose.rename or compose.overlay for kind composition). Absent when none is declared."
            },
            "keyword": {
              "type": "string",
              "description": "The keyword of the JSON Schema that failed (kind is schema), such as false, required or enum."
            },
            "behavior": {
              "type": "string",
              "description": "Name of the violated invariant (kind is invariant)."
            },
            "relation": {
              "type": "string",
              "description": "Name of the Relation that cannot be given to the Behaviors (kind is relation)."
            },
            "path": {
              "type": "string",
              "description": "JSON Pointer into the document that holds the Instance, for an element Instance (docs/config.md) from the position of the element (kind is schema, or identity for a missing or invalid ID, or relation for the reference that cannot be resolved; absent for an inverse Relation, and for an invariant of a document Instance; for an invariant of an element Instance it is the position of the element)."
            },
            "origin": {
              "type": "object",
              "required": [
                "file",
                "path"
              ],
              "additionalProperties": false,
              "description": "Where the value at path was written, when that is not the position path of the Instance file: the value of a composed Instance (docs/composition.md) came from a base file or from another position. The value at the longest prefix of path that the Instance has.",
              "properties": {
                "file": {
                  "type": "string",
                  "description": "Path of the file that holds the value, relative to the root directory; <path>[<n>] for the n-th (from 0) document of a file that holds several, when the value is one that the Instance file itself wrote."
                },
                "path": {
                  "type": "string",
                  "description": "JSON Pointer to the value in that file."
                }
              }
            },
            "reason": {
              "type": "string"
            }
          }
        }
      }
    }
  }
  ```

  </details>

**Exit 1:** At least one violation of severity error was found (a Schema violation, an identity violation, a Relation violation, or an invariant violation of severity error), or, with --strict, one of severity warning.

- **stdout:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `valid` | `boolean` | Yes | False exactly when the exit code is 1: a violation of severity error exists, or, with --strict, one of severity warning. |
  | `summary` | `object` | Yes |  |
  | `summary.errors` | `integer (min: 0)` | Yes | Number of violations of severity error. |
  | `summary.warnings` | `integer (min: 0)` | Yes | Number of violations of severity warning. |
  | `summary.infos` | `integer (min: 0)` | Yes | Number of violations of severity info. |
  | `summary.instances` | `integer (min: 0)` | Yes |  |
  | `summary.schemaViolations` | `integer (min: 0)` | Yes |  |
  | `summary.identityViolations` | `integer (min: 0)` | Yes |  |
  | `summary.relationViolations` | `integer (min: 0)` | Yes |  |
  | `summary.invariantViolations` | `integer (min: 0)` | Yes |  |
  | `violations` | `object[]` | Yes |  |
  | `violations[].severity` | `"error" \| "warning" \| "info"` | Yes | How serious a violation is, in the order error > warning > info. Only error (and warning with --strict) fails validate. |
  | `violations[].contract` | `string` | Yes | Contract of the Instance as <id>@<version>. |
  | `violations[].instance` | `string` | Yes | ID of the Instance (the value at the identity of its Contract). When the Instance has no ID, its file location. |
  | `violations[].file` | `string` | Yes | Path of the Instance file relative to the root directory; <path>[<n>] for the n-th (from 0) document of a file that holds several. |
  | `violations[].kind` | `"schema" \| "identity" \| "relation" \| "invariant" \| "composition"` | Yes | schema: the Instance violates the resolved Schema. identity: the Instance has no ID or its ID is not unique. relation: a reference of a Relation names no Instance or an Instance that violates its Schema, or a referring Instance of an inverse Relation violates its Schema. invariant: an invariant is violated. composition: a finding of the composition of the document of the Instance (compose.rename and compose.overlay, docs/composition.md). |
  | `violations[].code` | `string` | No | The code the Contract declares for the violation (the code of a Relation, of an invariant or of x-ssot-violation; the code of compose.rename or compose.overlay for kind composition). Absent when none is declared. |
  | `violations[].keyword` | `string` | No | The keyword of the JSON Schema that failed (kind is schema), such as false, required or enum. |
  | `violations[].behavior` | `string` | No | Name of the violated invariant (kind is invariant). |
  | `violations[].relation` | `string` | No | Name of the Relation that cannot be given to the Behaviors (kind is relation). |
  | `violations[].path` | `string` | No | JSON Pointer into the document that holds the Instance, for an element Instance (docs/config.md) from the position of the element (kind is schema, or identity for a missing or invalid ID, or relation for the reference that cannot be resolved; absent for an inverse Relation, and for an invariant of a document Instance; for an invariant of an element Instance it is the position of the element). |
  | `violations[].origin` | `object` | No | Where the value at path was written, when that is not the position path of the Instance file: the value of a composed Instance (docs/composition.md) came from a base file or from another position. The value at the longest prefix of path that the Instance has. |
  | `violations[].origin.file` | `string` | Yes | Path of the file that holds the value, relative to the root directory; <path>[<n>] for the n-th (from 0) document of a file that holds several, when the value is one that the Instance file itself wrote. |
  | `violations[].origin.path` | `string` | Yes | JSON Pointer to the value in that file. |
  | `violations[].reason` | `string` | Yes |  |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "valid",
      "summary",
      "violations"
    ],
    "properties": {
      "valid": {
        "type": "boolean",
        "description": "False exactly when the exit code is 1: a violation of severity error exists, or, with --strict, one of severity warning."
      },
      "summary": {
        "type": "object",
        "required": [
          "instances",
          "schemaViolations",
          "identityViolations",
          "relationViolations",
          "invariantViolations",
          "errors",
          "warnings",
          "infos"
        ],
        "properties": {
          "errors": {
            "type": "integer",
            "minimum": 0,
            "description": "Number of violations of severity error."
          },
          "warnings": {
            "type": "integer",
            "minimum": 0,
            "description": "Number of violations of severity warning."
          },
          "infos": {
            "type": "integer",
            "minimum": 0,
            "description": "Number of violations of severity info."
          },
          "instances": {
            "type": "integer",
            "minimum": 0
          },
          "schemaViolations": {
            "type": "integer",
            "minimum": 0
          },
          "identityViolations": {
            "type": "integer",
            "minimum": 0
          },
          "relationViolations": {
            "type": "integer",
            "minimum": 0
          },
          "invariantViolations": {
            "type": "integer",
            "minimum": 0
          }
        }
      },
      "violations": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "contract",
            "instance",
            "file",
            "kind",
            "severity",
            "reason"
          ],
          "properties": {
            "severity": {
              "type": "string",
              "enum": [
                "error",
                "warning",
                "info"
              ],
              "description": "How serious a violation is, in the order error > warning > info. Only error (and warning with --strict) fails validate."
            },
            "contract": {
              "type": "string",
              "description": "Contract of the Instance as <id>@<version>."
            },
            "instance": {
              "type": "string",
              "description": "ID of the Instance (the value at the identity of its Contract). When the Instance has no ID, its file location."
            },
            "file": {
              "type": "string",
              "description": "Path of the Instance file relative to the root directory; <path>[<n>] for the n-th (from 0) document of a file that holds several."
            },
            "kind": {
              "type": "string",
              "enum": [
                "schema",
                "identity",
                "relation",
                "invariant",
                "composition"
              ],
              "description": "schema: the Instance violates the resolved Schema. identity: the Instance has no ID or its ID is not unique. relation: a reference of a Relation names no Instance or an Instance that violates its Schema, or a referring Instance of an inverse Relation violates its Schema. invariant: an invariant is violated. composition: a finding of the composition of the document of the Instance (compose.rename and compose.overlay, docs/composition.md)."
            },
            "code": {
              "type": "string",
              "description": "The code the Contract declares for the violation (the code of a Relation, of an invariant or of x-ssot-violation; the code of compose.rename or compose.overlay for kind composition). Absent when none is declared."
            },
            "keyword": {
              "type": "string",
              "description": "The keyword of the JSON Schema that failed (kind is schema), such as false, required or enum."
            },
            "behavior": {
              "type": "string",
              "description": "Name of the violated invariant (kind is invariant)."
            },
            "relation": {
              "type": "string",
              "description": "Name of the Relation that cannot be given to the Behaviors (kind is relation)."
            },
            "path": {
              "type": "string",
              "description": "JSON Pointer into the document that holds the Instance, for an element Instance (docs/config.md) from the position of the element (kind is schema, or identity for a missing or invalid ID, or relation for the reference that cannot be resolved; absent for an inverse Relation, and for an invariant of a document Instance; for an invariant of an element Instance it is the position of the element)."
            },
            "origin": {
              "type": "object",
              "required": [
                "file",
                "path"
              ],
              "additionalProperties": false,
              "description": "Where the value at path was written, when that is not the position path of the Instance file: the value of a composed Instance (docs/composition.md) came from a base file or from another position. The value at the longest prefix of path that the Instance has.",
              "properties": {
                "file": {
                  "type": "string",
                  "description": "Path of the file that holds the value, relative to the root directory; <path>[<n>] for the n-th (from 0) document of a file that holds several, when the value is one that the Instance file itself wrote."
                },
                "path": {
                  "type": "string",
                  "description": "JSON Pointer to the value in that file."
                }
              }
            },
            "reason": {
              "type": "string"
            }
          }
        }
      }
    }
  }
  ```

  </details>

**Exit 2:** Input error or resolution error. Codes of the configuration and the binding: config-unreadable, config-format, invalid-contract-ref, contracts-outside-root, files-outside-root, binding-matches-nothing, ambiguous-binding, compose-conflict, abstract-contract-bound, invalid-select, invalid-id-template, invalid-members-template, select-required (docs/config.md). Codes of the Instance files: instance-not-object, no-instance, file-unreadable, duplicate-key, yaml-error, not-json-compatible, member-conflict (an element Instance, docs/config.md). Codes of the Contracts that the Relations of docs/relations.md make invalid: relation-via-wildcard, relation-kind-changed, relation-id-invalid. Codes of the composition of an Instance (docs/composition.md): extends-format, extends-unresolved, extends-outside-root, extends-cycle, operator-conflict, operator-value, operator-target-missing, operator-without-extends, clone-format, clone-source-missing, clone-cycle, variable-undefined, inherit-cycle. Codes of the Leaf modules: leaves-outside-root, leaf-module-unreadable, leaf-class-missing, leaf-source-import, leaf-class-conflict. Codes of the Behaviors (docs/behaviors.md): path-outside-root, behaviors-unreadable, behaviors-stale, bc-rejected, invariant-return-type, behavior-name-mismatch, override-signature, override-return-type and the others. Resolution errors of the Contracts (unknown-contract, identity-changed and the others of resolve) are reported as well.

- **stderr:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `errors` | `object[]` | Yes |  |
  | `errors[].code` | `string` | Yes |  |
  | `errors[].message` | `string` | Yes |  |
  | `errors[].path` | `string` | No | File path or JSON Pointer that locates the error. |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "errors"
    ],
    "properties": {
      "errors": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "code",
            "message"
          ],
          "properties": {
            "code": {
              "type": "string"
            },
            "message": {
              "type": "string"
            },
            "path": {
              "type": "string",
              "description": "File path or JSON Pointer that locates the error."
            }
          }
        }
      }
    }
  }
  ```

  </details>

---

### ssot.generate

Run the Renderer Contracts and write the generated files.

Reads the bindings of ssot.config.yaml (components.schemas.Config, generate). For each binding it resolves the input Schema of the Renderer Contract (a $ref of an SSOT Contract becomes the resolved Schema of that Contract without its closure), collects the Instances of the Contract (or the outputs of an operation Behavior), runs the Render Runtime and writes the result to the output path. Nothing is written when any binding fails. With --check nothing is written and a difference between the generated content and the files on disk (including a missing file) is reported as drift. With --content nothing is written either: the files are reported as with --check, and each report item holds the generated content. A binding with input.forEach writes one file for each rendering, and each file is reported and checked on its own: forEach: instance renders once for each Instance (optionally narrowed by include or exclude), with the value of the Instance (or its operation output) as the input; the output path may hold {id}, the ID of the Instance, but does not have to. forEach: { select, as } renders once for each element that the JSON Pointer pattern select picks in the value of each Instance (or in its operation output, an object), with the members of that value and the element as the input member named by as. With either form the output path may hold values of the input ({<name>[.<name>...]}, for example {<as>.id}), and two renderings that make the same path are output-conflict. An Instance with a violation of its Schema of severity error is an input error (instance-invalid); run validate for the report. An Instance whose violations of its Schema are of severity warning or info is rendered, as validate judges it valid.

**Usage:**

```
speckeeper ssot generate
```
```
speckeeper ssot generate --check
```
```
speckeeper ssot generate --content
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--root` | -r | No | `"."` | Directory that holds the Contract and Instance files. |
| `--check` |  | No | `false` | Do not write; report drift between generated content and the files on disk. |
| `--content` |  | No | `false` | Do not write; report as --check does and return the generated content of each file (files[].content). |
| `--renderer` |  | No |  | Run only this Renderer Contract (id). |

#### Exit Codes

**Exit 0:** Generation finished, or with --check or --content no drift was found.

- **stdout:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `files` | `object[]` | Yes |  |
  | `files[].path` | `string` | Yes |  |
  | `files[].status` | `"written" \| "unchanged" \| "drift" \| "removed" \| "skipped"` | Yes | unchanged: the file exists with the generated content, or exists and a binding with ifExists: keep keeps it. removed: the file of a binding with skipEmpty was deleted because the rendered content is empty (a check reports drift instead). skipped: the rendered content of a binding with skipEmpty is empty and no file exists, so none is made (also with --check and --content). |
  | `files[].content` | `string` | No | With generate --content: the generated content of the file (absent for a file that a binding with skipEmpty does not make). |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "files"
    ],
    "properties": {
      "files": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "path",
            "status"
          ],
          "properties": {
            "path": {
              "type": "string"
            },
            "status": {
              "type": "string",
              "enum": [
                "written",
                "unchanged",
                "drift",
                "removed",
                "skipped"
              ],
              "description": "unchanged: the file exists with the generated content, or exists and a binding with ifExists: keep keeps it. removed: the file of a binding with skipEmpty was deleted because the rendered content is empty (a check reports drift instead). skipped: the rendered content of a binding with skipEmpty is empty and no file exists, so none is made (also with --check and --content)."
            },
            "content": {
              "type": "string",
              "description": "With generate --content: the generated content of the file (absent for a file that a binding with skipEmpty does not make)."
            }
          }
        }
      }
    }
  }
  ```

  </details>

**Exit 1:** With --check or --content, at least one generated file differs from the file on disk.

- **stdout:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `files` | `object[]` | Yes |  |
  | `files[].path` | `string` | Yes |  |
  | `files[].status` | `"written" \| "unchanged" \| "drift" \| "removed" \| "skipped"` | Yes | unchanged: the file exists with the generated content, or exists and a binding with ifExists: keep keeps it. removed: the file of a binding with skipEmpty was deleted because the rendered content is empty (a check reports drift instead). skipped: the rendered content of a binding with skipEmpty is empty and no file exists, so none is made (also with --check and --content). |
  | `files[].content` | `string` | No | With generate --content: the generated content of the file (absent for a file that a binding with skipEmpty does not make). |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "files"
    ],
    "properties": {
      "files": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "path",
            "status"
          ],
          "properties": {
            "path": {
              "type": "string"
            },
            "status": {
              "type": "string",
              "enum": [
                "written",
                "unchanged",
                "drift",
                "removed",
                "skipped"
              ],
              "description": "unchanged: the file exists with the generated content, or exists and a binding with ifExists: keep keeps it. removed: the file of a binding with skipEmpty was deleted because the rendered content is empty (a check reports drift instead). skipped: the rendered content of a binding with skipEmpty is empty and no file exists, so none is made (also with --check and --content)."
            },
            "content": {
              "type": "string",
              "description": "With generate --content: the generated content of the file (absent for a file that a binding with skipEmpty does not make)."
            }
          }
        }
      }
    }
  }
  ```

  </details>

**Exit 2:** Input error or resolution error. Codes of the bindings: renderer-unreadable, renderer-format, path-outside-root, unknown-renderer, behaviors-unreadable, behaviors-stale, output-conflict, output-unreadable, mode-unsupported, ref-unsupported, unknown-operation, operation-failed, instance-invalid. A failure of the Render Runtime is reported as render-<kind> (render-invalid-contract, render-invalid-input, render-engine-not-found, render-invalid-engine-config, render-resource-not-found, render-render-failed). The errors of the configuration and the resolution of validate and resolve apply as well.

- **stderr:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `errors` | `object[]` | Yes |  |
  | `errors[].code` | `string` | Yes |  |
  | `errors[].message` | `string` | Yes |  |
  | `errors[].path` | `string` | No | File path or JSON Pointer that locates the error. |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "errors"
    ],
    "properties": {
      "errors": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "code",
            "message"
          ],
          "properties": {
            "code": {
              "type": "string"
            },
            "message": {
              "type": "string"
            },
            "path": {
              "type": "string",
              "description": "File path or JSON Pointer that locates the error."
            }
          }
        }
      }
    }
  }
  ```

  </details>

---

### ssot.impact

List the Instances affected by a change, following Relations in reverse.

Starting from one Instance, follows the reverse direction of every Relation (docs/relations.md) and prints the Instances that reference it directly or transitively, nearest first. The traversal is breadth-first and visits each Instance once, so a cycle of Relations ends it. A reference that names no Instance is not followed. The target is found by the Contract id (a Contract below it is accepted) and the Instance ID.

**Usage:**

```
speckeeper ssot impact --target foo.log.contracts.spec.requirement:REQ-001
```
```
speckeeper ssot impact --target foo.log.contracts.spec.requirement:REQ-001 --relation satisfies
```
```
speckeeper ssot impact --target foo.log.contracts.agent.agent:architect --file agent-contracts.yaml
```

#### Options

| Option | Aliases | Required | Default | Description |
|---|---|---|---|---|
| `--root` | -r | No | `"."` | Directory that holds the Contract and Instance files. |
| `--target` | -t | Yes |  | Instance to start from, as <contract id>:<instance id>. |
| `--relation` |  | No |  | Follow only Relations with this name. |
| `--file` |  | No |  | The document that holds the target: its location, a path relative to the root directory with [<n>] for the n-th document of a file that holds several. Needed when the target matches Instances of several documents or scopes (docs/config.md). |

#### Exit Codes

**Exit 0:** The affected Instances were listed (possibly none).

- **stdout:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `target` | `string` | Yes |  |
  | `impacted` | `object[]` | Yes |  |
  | `impacted[].contract` | `string` | Yes | Contract of the Instance as <id>@<version>. |
  | `impacted[].instance` | `string` | Yes | ID of the Instance. When the Instance has no ID, its file location. |
  | `impacted[].relation` | `string` | Yes | Name of the Relation of this Instance that references the Instance one step nearer the target. |
  | `impacted[].distance` | `integer (min: 1)` | Yes | Number of references between this Instance and the target (1 for a direct reference). |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "target",
      "impacted"
    ],
    "properties": {
      "target": {
        "type": "string"
      },
      "impacted": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "contract",
            "instance",
            "relation",
            "distance"
          ],
          "properties": {
            "contract": {
              "type": "string",
              "description": "Contract of the Instance as <id>@<version>."
            },
            "instance": {
              "type": "string",
              "description": "ID of the Instance. When the Instance has no ID, its file location."
            },
            "relation": {
              "type": "string",
              "description": "Name of the Relation of this Instance that references the Instance one step nearer the target."
            },
            "distance": {
              "type": "integer",
              "minimum": 1,
              "description": "Number of references between this Instance and the target (1 for a direct reference)."
            }
          }
        }
      }
    }
  }
  ```

  </details>

**Exit 2:** Input error or resolution error: invalid-target-ref (the target is not <contract id>:<instance id>), unknown-target (no Instance of that Contract has that ID), ambiguous-target (Instances of several documents or scopes have that ID; give --file), and the codes of the configuration, the binding, the Instance files and the Contracts that validate reports.

- **stderr:** format=`json`

  | Property | Type | Required | Description |
  |---|---|---|---|
  | `errors` | `object[]` | Yes |  |
  | `errors[].code` | `string` | Yes |  |
  | `errors[].message` | `string` | Yes |  |
  | `errors[].path` | `string` | No | File path or JSON Pointer that locates the error. |

  <details>
  <summary>JSON Schema</summary>

  ```json
  {
    "type": "object",
    "required": [
      "errors"
    ],
    "properties": {
      "errors": {
        "type": "array",
        "items": {
          "type": "object",
          "required": [
            "code",
            "message"
          ],
          "properties": {
            "code": {
              "type": "string"
            },
            "message": {
              "type": "string"
            },
            "path": {
              "type": "string",
              "description": "File path or JSON Pointer that locates the error."
            }
          }
        }
      }
    }
  }
  ```

  </details>

---

---

## Schemas

### AgentEvidence

Evidence supporting an agent finding.

Type: `object`

| Property | Type | Required | Description |
|---|---|---|---|
| `kind` | `enum(7 values)` | Yes |  |
| `target` | `string` | No | Target identifier (file path, command ID, schema name). |
| `location` | `string` | No | Location within the target (line number, JSON pointer). |
| `excerpt` | `string` | No | Relevant excerpt from the target. |

<details>
<summary>JSON Schema</summary>

```json
{
  "type": "object",
  "description": "Evidence supporting an agent finding.",
  "required": [
    "kind"
  ],
  "properties": {
    "kind": {
      "type": "string",
      "enum": [
        "file",
        "command",
        "schema",
        "diff",
        "stdout",
        "stderr",
        "text"
      ]
    },
    "target": {
      "type": "string",
      "description": "Target identifier (file path, command ID, schema name)."
    },
    "location": {
      "type": "string",
      "description": "Location within the target (line number, JSON pointer)."
    },
    "excerpt": {
      "type": "string",
      "description": "Relevant excerpt from the target."
    }
  }
}
```

</details>

### AgentFinding

A single finding from an agent audit or analysis.

Type: `object`

| Property | Type | Required | Description |
|---|---|---|---|
| `id` | `string` | No | Unique finding identifier. |
| `severity` | `"info" \| "warning" \| "error" \| "critical"` | Yes |  |
| `category` | `string` | Yes | Finding category (e.g. verifiability, ambiguity, granularity). |
| `target` | `string` | No | Target of the finding (spec ID, model type). |
| `location` | `string` | No | Location within the target. |
| `message` | `string` | Yes |  |
| `recommendation` | `string` | No |  |
| `confidence` | `number (min: 0, max: 1)` | No | Confidence score (0-1) for LLM-generated findings. |
| `evidence` | `object[]` | No |  |
| `evidence[].kind` | `enum(7 values)` | Yes |  |
| `evidence[].target` | `string` | No | Target identifier (file path, command ID, schema name). |
| `evidence[].location` | `string` | No | Location within the target (line number, JSON pointer). |
| `evidence[].excerpt` | `string` | No | Relevant excerpt from the target. |
| `details` | `Record<string, any>` | No |  |

<details>
<summary>JSON Schema</summary>

```json
{
  "type": "object",
  "description": "A single finding from an agent audit or analysis.",
  "required": [
    "severity",
    "category",
    "message"
  ],
  "properties": {
    "id": {
      "type": "string",
      "description": "Unique finding identifier."
    },
    "severity": {
      "type": "string",
      "enum": [
        "info",
        "warning",
        "error",
        "critical"
      ]
    },
    "category": {
      "type": "string",
      "description": "Finding category (e.g. verifiability, ambiguity, granularity)."
    },
    "target": {
      "type": "string",
      "description": "Target of the finding (spec ID, model type)."
    },
    "location": {
      "type": "string",
      "description": "Location within the target."
    },
    "message": {
      "type": "string"
    },
    "recommendation": {
      "type": "string"
    },
    "confidence": {
      "type": "number",
      "minimum": 0,
      "maximum": 1,
      "description": "Confidence score (0-1) for LLM-generated findings."
    },
    "evidence": {
      "type": "array",
      "items": {
        "type": "object",
        "description": "Evidence supporting an agent finding.",
        "required": [
          "kind"
        ],
        "properties": {
          "kind": {
            "type": "string",
            "enum": [
              "file",
              "command",
              "schema",
              "diff",
              "stdout",
              "stderr",
              "text"
            ]
          },
          "target": {
            "type": "string",
            "description": "Target identifier (file path, command ID, schema name)."
          },
          "location": {
            "type": "string",
            "description": "Location within the target (line number, JSON pointer)."
          },
          "excerpt": {
            "type": "string",
            "description": "Relevant excerpt from the target."
          }
        }
      }
    },
    "details": {
      "type": "object",
      "additionalProperties": true
    }
  }
}
```

</details>

### AgentRecommendedAction

A recommended action from an agent audit.

Type: `object`

| Property | Type | Required | Description |
|---|---|---|---|
| `kind` | `enum(6 values)` | Yes |  |
| `title` | `string` | Yes |  |
| `command` | `string` | No | CLI command to run (for run_command kind). |
| `target` | `string` | No | Target file or resource. |
| `rationale` | `string` | No |  |

<details>
<summary>JSON Schema</summary>

```json
{
  "type": "object",
  "description": "A recommended action from an agent audit.",
  "required": [
    "kind",
    "title"
  ],
  "properties": {
    "kind": {
      "type": "string",
      "enum": [
        "run_command",
        "edit_file",
        "review",
        "confirm",
        "block",
        "ignore"
      ]
    },
    "title": {
      "type": "string"
    },
    "command": {
      "type": "string",
      "description": "CLI command to run (for run_command kind)."
    },
    "target": {
      "type": "string",
      "description": "Target file or resource."
    },
    "rationale": {
      "type": "string"
    }
  }
}
```

</details>

### RequirementAuditResult

Top-level result from an agent audit. Canonical schema for agent interoperability across toolchains.

Type: `object`

| Property | Type | Required | Description |
|---|---|---|---|
| `summary` | `string` | Yes |  |
| `riskLevel` | `"low" \| "medium" \| "high" \| "critical"` | Yes |  |
| `findings` | `object[]` | Yes |  |
| `findings[].id` | `string` | No | Unique finding identifier. |
| `findings[].severity` | `"info" \| "warning" \| "error" \| "critical"` | Yes |  |
| `findings[].category` | `string` | Yes | Finding category (e.g. verifiability, ambiguity, granularity). |
| `findings[].target` | `string` | No | Target of the finding (spec ID, model type). |
| `findings[].location` | `string` | No | Location within the target. |
| `findings[].message` | `string` | Yes |  |
| `findings[].recommendation` | `string` | No |  |
| `findings[].confidence` | `number (min: 0, max: 1)` | No | Confidence score (0-1) for LLM-generated findings. |
| `findings[].evidence` | `object[]` | No |  |
| `findings[].evidence[].kind` | `enum(7 values)` | Yes |  |
| `findings[].evidence[].target` | `string` | No | Target identifier (file path, command ID, schema name). |
| `findings[].evidence[].location` | `string` | No | Location within the target (line number, JSON pointer). |
| `findings[].evidence[].excerpt` | `string` | No | Relevant excerpt from the target. |
| `findings[].details` | `Record<string, any>` | No |  |
| `recommendedActions` | `object[]` | No |  |
| `recommendedActions[].kind` | `enum(6 values)` | Yes |  |
| `recommendedActions[].title` | `string` | Yes |  |
| `recommendedActions[].command` | `string` | No | CLI command to run (for run_command kind). |
| `recommendedActions[].target` | `string` | No | Target file or resource. |
| `recommendedActions[].rationale` | `string` | No |  |
| `metadata` | `object` | No |  |
| `metadata.tool` | `string` | No |  |
| `metadata.command` | `string` | No |  |
| `metadata.version` | `string` | No |  |
| `metadata.generatedAt` | `string` | No |  |
| `metadata.adapter` | `string` | No |  |
| `metadata.model` | `string` | No |  |

<details>
<summary>JSON Schema</summary>

```json
{
  "type": "object",
  "description": "Top-level result from an agent audit. Canonical schema for agent interoperability across toolchains.",
  "required": [
    "summary",
    "riskLevel",
    "findings"
  ],
  "properties": {
    "summary": {
      "type": "string"
    },
    "riskLevel": {
      "type": "string",
      "enum": [
        "low",
        "medium",
        "high",
        "critical"
      ]
    },
    "findings": {
      "type": "array",
      "items": {
        "type": "object",
        "description": "A single finding from an agent audit or analysis.",
        "required": [
          "severity",
          "category",
          "message"
        ],
        "properties": {
          "id": {
            "type": "string",
            "description": "Unique finding identifier."
          },
          "severity": {
            "type": "string",
            "enum": [
              "info",
              "warning",
              "error",
              "critical"
            ]
          },
          "category": {
            "type": "string",
            "description": "Finding category (e.g. verifiability, ambiguity, granularity)."
          },
          "target": {
            "type": "string",
            "description": "Target of the finding (spec ID, model type)."
          },
          "location": {
            "type": "string",
            "description": "Location within the target."
          },
          "message": {
            "type": "string"
          },
          "recommendation": {
            "type": "string"
          },
          "confidence": {
            "type": "number",
            "minimum": 0,
            "maximum": 1,
            "description": "Confidence score (0-1) for LLM-generated findings."
          },
          "evidence": {
            "type": "array",
            "items": {
              "type": "object",
              "description": "Evidence supporting an agent finding.",
              "required": [
                "kind"
              ],
              "properties": {
                "kind": {
                  "type": "string",
                  "enum": [
                    "file",
                    "command",
                    "schema",
                    "diff",
                    "stdout",
                    "stderr",
                    "text"
                  ]
                },
                "target": {
                  "type": "string",
                  "description": "Target identifier (file path, command ID, schema name)."
                },
                "location": {
                  "type": "string",
                  "description": "Location within the target (line number, JSON pointer)."
                },
                "excerpt": {
                  "type": "string",
                  "description": "Relevant excerpt from the target."
                }
              }
            }
          },
          "details": {
            "type": "object",
            "additionalProperties": true
          }
        }
      }
    },
    "recommendedActions": {
      "type": "array",
      "items": {
        "type": "object",
        "description": "A recommended action from an agent audit.",
        "required": [
          "kind",
          "title"
        ],
        "properties": {
          "kind": {
            "type": "string",
            "enum": [
              "run_command",
              "edit_file",
              "review",
              "confirm",
              "block",
              "ignore"
            ]
          },
          "title": {
            "type": "string"
          },
          "command": {
            "type": "string",
            "description": "CLI command to run (for run_command kind)."
          },
          "target": {
            "type": "string",
            "description": "Target file or resource."
          },
          "rationale": {
            "type": "string"
          }
        }
      }
    },
    "metadata": {
      "type": "object",
      "properties": {
        "tool": {
          "type": "string"
        },
        "command": {
          "type": "string"
        },
        "version": {
          "type": "string"
        },
        "generatedAt": {
          "type": "string"
        },
        "adapter": {
          "type": "string"
        },
        "model": {
          "type": "string"
        }
      }
    }
  }
}
```

</details>

### TraceLinkResult

Result of trace link proposal with candidate links.

Type: `object`


### ImpactExplainResult

Human-readable explanation of impact analysis output.

Type: `object`


### AcceptanceCriteriaResult

Proposed acceptance criteria for design specs.

Type: `object`


### ImpactAnalysisOutput

JSON output from speckeeper impact --format json.

Type: `object`

| Property | Type | Required | Description |
|---|---|---|---|
| `target` | `string` | Yes |  |
| `targetType` | `string` | Yes |  |
| `direction` | `"upstream" \| "downstream" \| "both"` | No |  |
| `depth` | `integer` | No |  |
| `impactedNodes` | `object[]` | Yes |  |
| `impactedNodes[].id` | `string` | Yes |  |
| `impactedNodes[].type` | `string` | Yes |  |
| `impactedNodes[].depth` | `integer` | Yes |  |
| `impactedNodes[].impactType` | `"direct" \| "indirect"` | Yes |  |
| `impactedNodes[].relations` | `object[]` | No |  |
| `impactedNodes[].relations[].type` | `string` | No |  |
| `impactedNodes[].relations[].from` | `string` | No |  |
| `impactedNodes[].relations[].to` | `string` | No |  |

<details>
<summary>JSON Schema</summary>

```json
{
  "type": "object",
  "description": "JSON output from speckeeper impact --format json.",
  "required": [
    "target",
    "targetType",
    "impactedNodes"
  ],
  "properties": {
    "target": {
      "type": "string"
    },
    "targetType": {
      "type": "string"
    },
    "direction": {
      "type": "string",
      "enum": [
        "upstream",
        "downstream",
        "both"
      ]
    },
    "depth": {
      "type": "integer"
    },
    "impactedNodes": {
      "type": "array",
      "items": {
        "type": "object",
        "required": [
          "id",
          "type",
          "depth",
          "impactType"
        ],
        "properties": {
          "id": {
            "type": "string"
          },
          "type": {
            "type": "string"
          },
          "depth": {
            "type": "integer"
          },
          "impactType": {
            "type": "string",
            "enum": [
              "direct",
              "indirect"
            ]
          },
          "relations": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "type": {
                  "type": "string"
                },
                "from": {
                  "type": "string"
                },
                "to": {
                  "type": "string"
                }
              }
            }
          }
        }
      }
    }
  }
}
```

</details>
