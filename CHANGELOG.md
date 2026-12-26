# Changelog

## 0.22.0

### Changes that affect existing projects

- For a project without `ssot` in the config, only the items of this section and of "Fixes" change the behavior. The way to write annotations for `sources` does not change, and annotations inside JSDoc are read as before.
- The parsing and checking of the CLI arguments is now done by a program that `cli-contracts` generates. The exit codes for wrong arguments do not change. The following changes:
  - A mistyped command or option gets no suggestion (`Did you mean ...?`). A later version will bring the suggestions back.
  - The messages for wrong arguments do not show the given value or the name of the unknown command or option. The message for too many arguments (`error: too many arguments`) does not show the command and the number of arguments either.
  - The messages for a missing required option, and for wrong use of `--contract` and `--instance` of `ssot resolve`, change.
  - `review ingest --help` and `review rebaseline --help` show only the options of that command.
  - The help wraps at 80 columns, whatever the width of the terminal.
- In the declarations that `speckeeper extract` prints, `file.exists` of `--config` and of `scaffold --source` is gone, and the `value_name` of an option that can be repeated has a form such as `id...`. The commands behave as before.
- The transitive coverage of `check --coverage` counts only the IDs that are in the models. In a project with a custom `scanner`, the figure can go down after the upgrade, and the check fails when it goes below the threshold.
- For a finding on a spec written in YAML or JSON, `lint` shows its file and line (`File: design/requirements.yaml:12`). With `--format json`, they are in `locations`. The output of `--format github` does not change.
- A failure of `check` shows the name of the field when the message does not have it (`Field:`), and, for a spec written in YAML or JSON, the file and the line (`File:`). The existing lines and fields of `lint` and `check` and their exit codes do not change.
- `verifyTests` and `parseTestResults` read the output of `go test -json` in `resultPath`. The previous version could not read it, and gave `notFound` for every ID. A failed Go test is now in `failed`, so a check that uses the result can fail after the upgrade.
- When the JSON file in `resultPath` does not have the form of a test report, the error of `verifyTests` names the file and the reason (`TestReportFormError: ...`), in place of an error such as `Cannot read properties of null`. The exit code of `check` does not change.
- `RELATION_CONSTRAINTS` is now a table to read. Changing it does not change the result of `validateRelationLevel`. The constraints of each relation type are decided by the same Contract (`contracts/`) as those of `speckeeper lint`.
- `detectCycles` is slower for input in which very many relations start from one item (with 20,000 relations from one item, it takes from more than ten times to several tens of times as long). The result does not change.
- `handlebars` is no longer a dependency. If the code of your project uses `handlebars`, add it to the dependencies of the project.
- When a label of the input flowchart of `speckeeper scaffold` contains a lone CR, it becomes LF in the generated files.
- The declarations that `speckeeper agents` prints follow the internal structure of the package. Those of deleted files are gone, and those of the Contract for the checks of `speckeeper lint`, the Renderer Contracts of `speckeeper scaffold`, the files generated from them and others are added.
- In `docs/design/` of the package, `functional-requirements.md`, `nonfunctional-requirements.md` and `constraints.md` are replaced by `design-items.md`.
- The package no longer has the folder `specs/` (the design of speckeeper itself as JSON). `speckeeper build` writes the `specs/` of a project as before.
- The common checks of `speckeeper lint` (duplicate IDs, targets of references, levels of relations, cycles, orphans, phase) are declared as Contracts in `contracts/` and are in the package. The diagnostics and the exit codes do not change.

### New features

- With `ssot` in the config, `check` compares the requirements of `ssot.config.yaml` with the annotations and the test results. An annotation with an ID that does not exist, an ID that two items have, a test with even one failed or skipped result, and a requirement without an implementation or a test are failures. Annotations and the titles of results are linked to a requirement by its ID, and also by the ID of a design item or a decision that satisfies it. A requirement whose acceptance criteria are all verified otherwise than by a test needs no test. The summary shows, of all requirements, the number and the ratio of those with code and of those with a test.
- With test result files in `ssot.results` (JUnit XML, the JSON of Vitest or Jest, the output of `go test -json`), `check` looks at the test results of each requirement and fails a requirement without a result. When `fragments` is written too, the results linked to the tests with `@verifies` decide, not the IDs in the titles of the results. When even one failed result is linked to no test, `check` fails, also for the failure of a test outside the files of `fragments` and for a failure outside the tests, such as in `TestMain` of Go. No result can be linked to a test whose title is no string (`it(title, …)`) or to a test inside an outermost loop or `if`, so in a file with such a test that has `@verifies`, a skipped result that is linked to no test is a failure too.
- With `ssot`, `impact` also follows the relations of the items of `ssot.config.yaml`, and prints the places of the annotations (`locations` in `--format json`). With `ssot.fragments`, it prints the places of the fragments of code, the files of `files` and `generated`, and the tests that are linked to the items.
- With `ssot.fragments`, `check` reads the sources by declaration, method and test (fragments), and fails an implementation without `@implements`, a test without `@verifies`, and a file that is in no role. It reads TypeScript, JavaScript, Go, Rust, shell, Python, PHP, Swift and C. Other source code (`.rb`, `.java`, `.ps1`, `.vue`, `.sql`, `.prisma`, `.tf`, `.hbs`, `.tpl`, `.css`, `.html`, `Makefile` and so on, and a file without an extension whose `#!` line names an interpreter such as ruby or perl, or that is executable) fails too when it is in no role. Its content is not read, so put it into the globs of `files` or another role and link it to requirements.
- In a project with `ssot.fragments`, one line of the summary of `check` (`Not checked (no known source type)`) shows, by kind, the number of files that are in no role and are not known to be source code (`.json`, `.toml`, `LICENSE` and so on). They are not a failure. `check --verbose` also lists the files. To check them, write them in a line of `files` or another role.
- A line of `ssot.testSupport` can also have files of a language that is not read by fragment (such as `.sql`). Each file counts as one helper that is linked to the `items` of the line.
- `typescript` is now an optional peer dependency (the range is `*`, so it installs in a project with any version). It is used to read the fragments of TypeScript and JavaScript, which needs 5.x or 6.x. With 7.x, an error tells you to install 5.x or 6.x. A file with syntax that the installed version cannot read fails with the version, the file and the line, and its fragments are not counted. What TypeScript rejects but can still be read into the right fragments, such as `0755`, `'\033[31m'` and parameter decorators in a JavaScript file, is not a failure. A project that does not read these two languages with `ssot.fragments` does not need it.
- Write the annotation of a fragment as `@implements <ID>` or `@verifies <ID>` in a comment on the line directly before it. Separate several IDs with spaces or commas. A word that is no ID, and an annotation in a documentation comment such as JSDoc or in `/* */`, are failures.
- When the language of the test file differs from the language of the code that it verifies, write the language, as in `@verifies(go) <ID>`. This is the language that a pass counts for. For a test whose results are split by language, a failed or skipped result in another language that the item applies to is a failure too.
- A call of a function that holds shared tests (`suite(make)`) counts as a test when `@verifies` is on the line directly before it (TypeScript, JavaScript).
- A test script without test functions, `describe` or `it` counts as one test, the whole file, when its file header has `@verifies`.
- With `{ files, items }` lines in `files`, `generated`, `vendored`, `testSupport` and `testData` of `ssot`, files that cannot hold an annotation and generated files are linked to the IDs of `items`.
- YAML, a Dockerfile and similar files are linked to the IDs that they implement with `# @implements <ID>` in the file header, and a document with a line `<!-- @implements <ID> -->`.
- `check` looks at whether the fragments of the implementation, the files of `files`, the tests, the helpers of `testSupport`, the files of `generated` and the lines of `vendored` and `testData` reach a requirement (directly, or through a design item or a decision), and fails what does not.
- To only count what reaches no requirement, without failing, write `{ enforce: false, reason: '<reason>' }` in `ssot.requireRequirementTrace`. The top of the summary shows the reason and, by role, the number of what reaches none.
- With `ssot.coverage`, `check` looks at whether each design item, decision and requirement has an implementation and a test in every language it applies to. `mode` is `markers`, which counts by the annotations, or `results`, which counts by the results of the tests that passed.
- `mode: results` also links the results of tests such as `describe.each` and `it.each`, whose titles have the values filled in, together to the original test (TypeScript, JavaScript).
- `ssot.coverage` also looks at whether each acceptance criterion with `verificationMethod: test` has a test in every language of its item. With `criteria: count`, this is only counted, without failing.
- An item whose acceptance criteria have only `review`, `demo`, `inspection` or `analysis` as `verificationMethod` needs no test. Write the record of the verification in `evidence` of the acceptance criterion, as the path of a file that git tracks or the ID of another item. A criterion without a record is only counted, without failing. A file or an ID that is not found is a failure.
- The summary of `ssot.coverage` shows the items and the acceptance criteria by how they are verified: by a test, with a record, without a test, and without a record. With `mode: results`, it also separates those with a failed or skipped result and those with a test but no result, with their IDs.
- With `ssot.values` set to `true`, values that differ in `values` of the design items and decisions, and the name of an error that is not in the text of a fragment, are failures.
- With globs of Markdown files in `ssot.docs`, text outside the markers of embedoc is a failure, except headings and lines with `<!-- @implements <ID> -->`.
- With `ssot.requireUsecase` set to `true`, a requirement that names no use case is a failure.
- An unknown field in `ssot`, and a value of the wrong form, fail with the name of the field. An unknown field outside `ssot` is ignored as before.
- The package now has the standard Contracts in `ssot/standard/`: requirements (functional, non-functional, constraint), use cases, terms, design items, decisions, explanations and external items. To use them, write `node_modules/speckeeper/ssot/standard` in `contracts` of `ssot.config.yaml`.
- A standard requirement must have a record of the person who decided it (`kind: decision` in `basis`) and the state of the confirmation (`confirmation`). A field that is not declared is an error, and a relation field without a value (`<type>Targets` and `relationNotes`) can be left out.
- `review` has the new context `ssot-trace`. It puts the target item, and the text of the fragments of the implementation and of the tests that name it, into the packet. The public API has it as `ssotTraceContext`.
- When a record of `ssot-trace` is stale, `lint` shows whether the item, a fragment or a test changed, with its name and the linked requirements. A fragment that only moved to other lines does not make the record stale.
- `speckeeper/embedoc` has two new embeds for embedoc. `ssotText` (`ssot_text`) writes the text of an item of the SSOT into a document, and `testExample` (`test_example`) the lines of a `#region` of a test file.
- `verifyTests` and `parseTestResults` can read the output of `go test -json`.
- The public types now include `SsotSettings`, `MetaModelLintRule` and `MetaModelCheckResult`.

### Fixes

- `verifyTests` and `parseTestResults` also read an ID in the title of a test in JUnit XML (`FR-001 stores the order`, `adds the order [FR-001]`). The previous version read only IDs in the form of a function name (`test_fr_001`), and gave `notFound` for an ID in a title.
  - An ID in an argument, a subtest name or a data set name does not count, as before (`test_login[FR-001]`, `TestLogin/FR-001`, `testLogin with data set "FR-001"`).
  - When a test with an ID in its title failed or was skipped, an ID that passed in the previous version can become `failed`.
- `docs/scaffold-mermaid-spec.md` described checker functions that do not exist. It now describes writing `sources` in the config. The options of `scaffold` (`-F`, `--format`), the level constraints of each relation type, and an example that did not fit these constraints are corrected too.
- The documents and the help no longer promise features that never had an implementation: the generation of diagrams (C4, ER and state diagrams), the comparison with CloudFormation, Terraform, Prisma, Step Functions and EventBridge, a check of layer violations, and a JSON Schema that is generated from the entities (an exporter of the model writes it). The behavior does not change.
- The repository and the package now have the file `LICENSE` (MIT, as `package.json` and the README already said).
- Outdated descriptions in `docs/` now match the current behavior. The example of `model-guide.md` uses `deepValidation` instead of the deprecated `externalChecker`, and the diagram of the overall flow and the links of `framework_requirements_spec.md` and the places of the models in `model_entity_catalog.md` are corrected.

## 0.21.1

- Removed `speckeeper ssot compile-behaviors`. Move to the folder that you passed as `--root` and run `npx ssot-contracts compile-behaviors` with the other arguments.

## 0.21.0

- `speckeeper ssot compile-behaviors` can generate the check code for JavaScript, Go, Rust, Python and PHP.
- `verifyTests` matches annotations in Go, Rust, Python and PHP tests and reads the test results of each requirement from JUnit XML.
