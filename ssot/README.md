# ssot/ — the design of speckeeper, written in ssot-contracts

<!--@embedoc:ssot_text id="SSOTDIR-101"-->
The specifications of speckeeper (requirements, use cases, architecture, artifacts, CLI commands, test references, ...) are [ssot-contracts](https://www.npmjs.com/package/ssot-contracts) Instances (a development dependency, published version only). `ssot-contracts validate` checks them and `ssot-contracts generate` writes the documents and machine-readable files from them.

| Path | Role | Edited by |
| --- | --- | --- |
| `ssot/instances/<model>.yaml` | The specifications of one model (one YAML document each): the source of truth | hand |
| `ssot/contracts/` | One Contract per model: the schema, the relations and the checks (invariants) of the specifications | hand |
| `cli-contract.yaml` | Its commands are bound as Instances of `speckeeper.declared-command` (`ssot.config.yaml`); the specification of a command is compared with its declaration through a Relation | hand |
| `test-results/**/*.json`, `ssot/models/test-report-none.json` | Bound as Instances of `speckeeper.test-report`; a test reference reads the report its `source.resultPath` names (a path from the root under `test-results/`). The second file is an empty report that keeps the binding valid when no run has left one | test run / hand |
| `ssot/behaviors/` | `validate` と `generate` が読み込む事前生成済みの Behavior | `npm run ssot:generate`（`scripts/compile-contracts.mjs`）で生成 |
| `ssot/renderers/` | Renderer Contracts and Handlebars templates (the layout of every generated Markdown document) | hand |
| `ssot/models/model-summary.yaml`, `model-catalog.yaml` | The list of models that `docs/model_entity_catalog.md` shows (checked against the Contracts by `test/ssot/ssot-contracts.test.ts`) | hand |
| `ssot/models/design.yaml` | The Instance of the whole design: it holds `coverageThreshold` and `areas` (the areas of the IDs of the design items: their order, their groups and the titles of their sections); its Contract takes every Instance of each model through a Relation with `all: true` | hand |
| `ssot/generated/` | Sections written by `generate`; the `ssot_output` embed (`embeds/ssot-output.ts`) places them into `docs/` | generated |
| `docs/design/`, `docs/directory-entries.md`, `specs/` | Written by `generate` | generated |
| `ssot.config.yaml` | Binds the Instance files to their Contracts and lists the files `generate` writes | hand |
<!--@embedoc:end-->

## Commands

<!--@embedoc:ssot_text id="SSOTDIR-102"-->
```bash
npm run ssot:generate   # Behavior と、文書・specs の生成物を書く。Contract・Instance・生成元の版を変更したときに実行し、差分を commit する
npm run ssot:validate   # ssot-contracts validate: the lint, check and check --coverage of the design
npm run ssot:check      # the files that ssot:generate writes are up to date
npm run docs            # generate, then embedoc build
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="SSOTDIR-103"-->
`ssot-contracts validate` exits with 1 for a violation of severity error (and, with `--strict`, warning). Without `--strict` it ends with 0 on the warnings of the external checks (a test result file that is not there before the tests ran) and on the items that no test covers.

An Instance file under `ssot/instances/` that no binding of `ssot.config.yaml` selects takes part in no check; `test/ssot/ssot-contracts.test.ts` fails for it. A relation is written in its `<type>Targets`; `relationNotes` is optional and holds a note for some relations only, and a note whose type and target are not in the `<type>Targets` of its type is a violation (`relationNotesAgree`). A field that the Contract of an item does not declare is a violation of its schema.

The Contracts have no Leaf of their own: the checks and the ordering and grouping of the documents are written in the Behaviors, with the standard Leaves `Std.matches` (a value against a pattern), `Std.cycleClosingEdges` (the search for the relations that close a cycle), `Std.anyMatches` (the patterns that are data) and `Std.jsonText` (the quoted defaults in a message). Orders that need a comparison of strings are those of UTF-16 code units.
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="SSOTDIR-104"-->
`ssot/standard/` holds the Contracts that the package ships: requirements, terms and use cases, the items of the trace (design items, decisions and explanations, under the abstract `speckeeper.trace-item`), external items and roles, which other projects read with `contracts: [node_modules/speckeeper/ssot/standard]`. They use no Leaf except the standard `Std.matches`; a check that needs the design of speckeeper belongs to `speckeeper.design`.

One binding of `generate` (`forEach: instance` with the operation `jsonSchema` of `speckeeper.entity`) writes `specs/schemas/entities/<ID>.json` for every entity Instance. When an entity is deleted, delete the file of its ID too: `generate` does not remove it.

`behaviors` の指定がある場合、`speckeeper ssot validate` と `speckeeper ssot generate` はそのディレクトリの生成物を使う。読み込めない場合や契約と一致しない場合は終了コード 2 を返す。指定を省くと従来どおり実行時に生成する。CI は `npm run ssot:check` で生成物の差分を検査する。

CI validates, and fails when `generate --check` finds a difference or `npm run docs` changes `README.md`, `docs/`, `ssot/` or `specs/`.
<!--@embedoc:end-->
