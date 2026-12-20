# speckeeper の検査の棚卸しと ssot-contracts への対応

ssot-contracts への移行（speckeeper の自己検査を ssot-contracts に移行する issue）の同等性の記録である。移行の元の試験（speckeeper の結果の取得値 `expected/`・文書の埋め込みの期待値 `expected-render/`・mutation の一覧・同等性の試験）は、foo-log-inc/ssot-contracts の `test/fixtures/speckeeper/` と `test/speckeeper*.test.ts` にある。この文書の `test/`・`test/support/` のパスは、そのリポのパスである。speckeeper のリポでは、Instance（正本）・Contract・Leaf・Renderer Contract・一覧の Instance を `ssot/` に、設定を `ssot.config.yaml` に置き、試験は `test/ssot/ssot-contracts.test.ts` である。移行に使った変換のスクリプト（`design/*.yaml` から Instance への変換）は、Instance を正本にした時点で廃止した（`ssot/README.md`）。

speckeeper が自身の `design/` に対して実行する検査の一覧である。ssot-contracts の Contract の Behavior への移行の同等性を試験するための基礎資料とする。

- 対象: foo-ogawa/speckeeper の main の `28c5f3e`（Merge pull request #156 security/npm-audit-lockfile-fix）
- 対象のコマンド: `speckeeper lint`、`speckeeper check`、`speckeeper check --coverage`
- 「ssot-contracts の Contract の Behavior」の欄は空欄とし、後の段階で埋める

## 1. 実行の経路

| コマンド | 経路 | ソース |
|---|---|---|
| `lint` | 各モデルの `lintAll`（仕様が 0 件のモデルは実行しない）→ `runDesignLint`。info は `--strict` を付けない限り表示しない。終了コード 1 は「error が 1 件以上、または `--strict` かつ warning が 1 件以上」 | `src/cli/lint.ts:114`（`runModelLint`）、`src/cli/lint.ts:86` |
| `check` | 設定の `sources` に対する全体走査（`runGlobalScan`）→ 走査結果が有る仕様への deep validation → 走査で見つからない仕様の報告 → 外部検査（`externalChecker`）。終了コード 1 は「失敗の結果が 1 件以上、または `--strict` かつ warning が 1 件以上」 | `src/cli/check.ts:45`、`src/cli/check.ts:279` |
| `check --coverage` | `check` の経路に続けて、各モデルの `coverageChecker` と推移的カバレッジを実行する。閾値は `coverage.threshold`（既定 80%） | `src/cli/check.ts:199` |
| 設定の読み込み（全コマンド共通） | `design/*.yaml` を読み込み、各仕様をモデルのスキーマ（zod）で検証する。不一致は例外で停止する（この検査は 2 章の一覧の対象外。同等性の対象として 6 章に記載する） | `src/core/model.ts:1043`（`validateSpecs`）、`src/core/model.ts:1026`（`resolveModel`） |

## 2. 検査の一覧

「実行の単位」は、検査が 1 回に見る対象である。「実行の結果」は、`design/` の現在の仕様データに対する実測であり、`対象件数 / 該当件数` の形で記載する。該当件数は、失敗の条件に当てはまった件数である。実測の方法は 4 章に記載する。

### 2.1 A: モデルの lintRules（25 件）

`speckeeper lint` が各モデルの `lintAll` から実行する。継承で有効な検査は、有効なモデルの欄に実際に有効なモデルを記載する。`FR`・`NFR`・`CR` は `RequirementModelBase`、`ACTOR-COMP`・`EXT`・`CONT` は `ComponentModelBase` から継承する。

| No | 検査の ID | 有効なモデル | 実行の単位 | 重大度 | 失敗の条件 | ソース | 実行の結果 | Behavior |
|---|---|---|---|---|---|---|---|---|
| A-01 | `acceptanceCriteria-min-1` | functional-requirement、nonfunctional-requirement、constraint | 1 件 | error | `acceptanceCriteria` が配列でない、または 1 件未満 | `design/_models/requirement.ts:89`（`src/core/dsl/lint-rules.ts:30`） | 実行（87 / 0） | `speckeeper.requirement.acceptanceCriteriaMin1`（Schema の `minItems` も同じ条件を拒否する。到達不能の扱いは 10 章） |
| A-02 | `acceptanceCriteria-id-format` | functional-requirement、nonfunctional-requirement、constraint | 1 件 | warning | `acceptanceCriteria` の ID に、仕様の ID と `-` で始まらない物がある | `design/_models/requirement.ts:90`（`src/core/dsl/lint-rules.ts:73`） | 実行（87 / 0） | `speckeeper.requirement.acceptanceCriteriaIdFormat`（`filter`・`startsWith`・`length`） |
| A-03 | `req-id-format` | functional-requirement、nonfunctional-requirement、constraint | 1 件 | warning | ID が `^{idPrefix}-\d{3,4}$` に一致しない（`idPrefix` はモデルごとに `FR`・`NFR`・`CR`） | `design/_models/requirement.ts:92` | 実行（87 / 0） | `speckeeper.functional-requirement.reqIdFormat`・`speckeeper.nonfunctional-requirement.reqIdFormat`・`speckeeper.constraint.reqIdFormat`（親 `speckeeper.requirement` は抽象の Behavior を宣言し、子が接頭辞ごとに実装する） |
| A-04 | `has-rationale` | functional-requirement、nonfunctional-requirement、constraint | 1 件 | info | `rationale` が未設定、または空白のみ | `design/_models/requirement.ts:97`（`src/core/dsl/lint-rules.ts:12`） | 実行（87 / 50） | `speckeeper.requirement.hasRationale` |
| A-05 | `has-description` | actor-component、external-system、container | 1 件 | warning | `description` が未設定、または空白のみ | `design/_models/architecture.ts:98`（`src/core/dsl/lint-rules.ts:12`） | 実行（18 / 0） | `speckeeper.component.hasDescription`（`actor-component`・`external-system`・`container` が継承） |
| A-06 | `relation-from-to-different` | relation | 1 件 | error | `from` と `to` が同一 | `design/_models/architecture.ts:183` | 実行（16 / 0） | `speckeeper.arch-relation.relationFromToDifferent` |
| A-07 | `has-purpose` | artifact | 1 件 | error | `purpose` が未設定、または空白のみ | `design/_models/artifact.ts:47`（`src/core/dsl/lint-rules.ts:12`） | 実行（4 / 0） | `speckeeper.artifact.hasPurpose`（Schema の `minLength` も拒否する。到達不能の扱いは 10 章） |
| A-08 | `artifact-id-format` | artifact | 1 件 | error | ID が `^ART-\d+$` に一致しない | `design/_models/artifact.ts:49` | 実行（4 / 0） | `speckeeper.artifact.artifactIdFormat`（Schema の `pattern` も拒否する。到達不能の扱いは 10 章） |
| A-09 | `artifact-generated-from-valid` | artifact | 1 件 | warning | `generatedFrom` が設定され、かつ `ART-` で始まらない | `design/_models/artifact.ts:55` | 実行（4 / 0） | `speckeeper.artifact.artifactGeneratedFromValid` |
| A-10 | `has-description` | actor | 1 件 | warning | `description` が未設定、または空白のみ | `design/_models/usecase.ts:95`（`src/core/dsl/lint-rules.ts:12`） | 実行（6 / 0） | `speckeeper.actor.hasDescription` |
| A-11 | `mainFlow-min-1` | usecase | 1 件 | error | `mainFlow` が配列でない、または 1 件未満 | `design/_models/usecase.ts:159`（`src/core/dsl/lint-rules.ts:30`） | 実行（7 / 0） | `speckeeper.usecase.mainFlowMin1` |
| A-12 | `has-actor` | usecase | 1 件 | error | `actor` が未設定、または空白のみ | `design/_models/usecase.ts:160`（`src/core/dsl/lint-rules.ts:12`） | 実行（7 / 0） | `speckeeper.usecase.hasActor` |
| A-13 | `has-definition` | term | 1 件 | error | `definition` が未設定、または空白のみ | `design/_models/term.ts:74`（`src/core/dsl/lint-rules.ts:12`） | 実行（20 / 0） | `speckeeper.term.hasDefinition` |
| A-14 | `term-acronym-has-expanded-form` | term | 1 件 | warning | `category` が `acronym` で、`expandedForm` が未設定 | `design/_models/term.ts:76` | 実行（20 / 0） | `speckeeper.term.termAcronymHasExpandedForm` |
| A-15 | `has-description` | directory-entry | 1 件 | error | `description` が未設定、または空白のみ | `design/_models/directory-entry.ts:51`（`src/core/dsl/lint-rules.ts:12`） | 実行（4 / 0） | `speckeeper.directory-entry.dirHasDescription`（Schema の `minLength` も拒否する。到達不能の扱いは 10 章） |
| A-16 | `dir-path-ends-with-slash` | directory-entry | 1 件 | warning | `path` が `/` で終わらず、かつ `filePattern` が未設定 | `design/_models/directory-entry.ts:53` | 実行（4 / 0） | `speckeeper.directory-entry.dirPathEndsWithSlash` |
| A-17 | `dir-has-artifact-or-children` | directory-entry | 1 件 | info | `artifactId` が未設定、かつ `children` が未設定または空 | `design/_models/directory-entry.ts:59` | 実行（4 / 0） | `speckeeper.directory-entry.dirHasArtifactOrChildren` |
| A-18 | `attributes-min-1` | entity | 1 件 | warning | `attributes` が配列でない、または 1 件未満 | `design/_models/concept-model.ts:98`（`src/core/dsl/lint-rules.ts:30`） | 実行（9 / 0） | `speckeeper.entity.attributesMin1` |
| A-19 | `cmd-has-description` | cli-command | 1 件 | error | `description` が未設定、または 5 文字未満 | `design/_models/cli-command.ts:394` | 実行（19 / 0） | `speckeeper.cli-command.cmdHasDescription` |
| A-20 | `examples-min-1` | cli-command | 1 件 | warning | `examples` が配列でない、または 1 件未満 | `design/_models/cli-command.ts:399`（`src/core/dsl/lint-rules.ts:30`） | 実行（19 / 0） | `speckeeper.cli-command.examplesMin1` |
| A-21 | `cmd-has-exit-codes` | cli-command | 1 件 | info | `exitCodes` が 0 件 | `design/_models/cli-command.ts:401` | 実行（19 / 0） | `speckeeper.cli-command.cmdHasExitCodes` |
| A-22 | `verifiesRequirements-min-1` | test-ref | 1 件 | error | `verifiesRequirements` が配列でない、または 1 件未満 | `design/_models/test-ref.ts:83`（`src/core/dsl/lint-rules.ts:30`） | 実行（46 / 0） | `speckeeper.test-ref.verifiesRequirementsMin1`（Schema の `minItems` も拒否する。到達不能の扱いは 10 章） |
| A-23 | `test-has-source` | test-ref | 1 件 | error | `source.path` が未設定 | `design/_models/test-ref.ts:85` | 実行（46 / 0） | `speckeeper.test-ref.testHasSource` |
| A-24 | `id-format` | test-ref | 1 件 | warning | ID が `^TEST-\d{3}$` に一致しない | `design/_models/test-ref.ts:90`（`src/core/dsl/lint-rules.ts:52`） | 実行（46 / 0） | `speckeeper.test-ref.testRefIdFormat` |
| A-25 | `test-has-patterns` | test-ref | 1 件 | info | `testCasePatterns` が未設定または 0 件 | `design/_models/test-ref.ts:92` | 実行（46 / 1） | `speckeeper.test-ref.testHasPatterns` |

`boundary`・`layer` の 2 モデルは `lintRules` が空であり、検査を持たない（`design/_models/architecture.ts:150`、`design/_models/architecture.ts:165`）。`ComponentModelBase` 自体は登録されない（登録は 17 モデルであり、`design/_models/index.ts` の `allModels`）。

### 2.2 B: cli-command の lintAll の追加検査（3 件）

`CLICommandModel` は `lintAll` を上書きし、`lintRules` に無い検査を追加する（`design/_models/cli-command.ts:505`）。実装は `src/generated/program.ts` を TypeScript の AST で解析し（`parseCommanderCLI`、`cli-command.ts:162`）、契約は `cli-contract.yaml` を読む（`parseContract`、`cli-command.ts:335`）。どちらかのファイルが読めない場合は、`lint` が例外で停止する。

| No | 検査の ID | 対象のモデル | 実行の単位 | 重大度 | 失敗の条件 | ソース | 実行の結果 | Behavior |
|---|---|---|---|---|---|---|---|---|
| B-01 | `cmd-spec-impl-mismatch` | cli-command | 1 件（仕様ごと） | error | `checkCLICommand` が 1 件以上の error を返す。条件は次の 8 種: 実装にコマンドが無い／仕様のオプションが実装に無い／別名（alias）の相違／値を取るかの相違（`boolean` 以外は値を取る）／既定値の相違／実装のオプションが仕様に無い／引数の並びの相違／引数の必須・任意の相違 | `design/_models/cli-command.ts:512`（`checkCLICommand`、`cli-command.ts:260`） | 実行（19 / 0） | `speckeeper.cli-command.cmdSpecMatchesImplementation`（C-01 と同じ 1 つの不変条件。9 章） |
| B-02 | `cmd-spec-contract-mismatch` | cli-command | 1 件（仕様ごと） | error | `checkCLICommandAgainstContract` が 1 件以上の error を返す。条件は次の 3 種: パラメータの必須・任意が契約と相違／選択肢（choices と契約の enum）の相違／終了コードの集合の相違。契約に宣言が無いコマンドは対象外 | `design/_models/cli-command.ts:520`（`checkCLICommandAgainstContract`、`cli-command.ts:347`） | 実行（19 / 0） | `speckeeper.cli-command.cmdSpecMatchesContract` |
| B-03 | `cmd-impl-without-spec` | cli-command | 1 件（実装のコマンドごと） | error | 実装に有るコマンドと同名の仕様が無い | `design/_models/cli-command.ts:531` | 実行（実装のコマンドごと / 0） | `speckeeper.design.implementedCommandsHaveSpecs`（仕様全体の検査。集約の Instance の不変条件） |

### 2.3 C: externalChecker（2 件）

`check` が `runLegacyChecks` から実行する（`src/cli/check.ts:366`）。`sourcePath` を返す仕様ごとに、対象ファイルの存在を確認し（無い場合は 3.5 の G-05）、`check` を呼ぶ。

| No | 検査の ID（関数名） | 対象のモデル | 実行の単位 | 失敗の条件 | ソース | 実行の結果 | Behavior |
|---|---|---|---|---|---|---|---|
| C-01 | `CLICommandModel.externalChecker`（`checkCLICommand`） | cli-command | 1 件（仕様ごと） | B-01 と同じ関数を `check` でも実行する。条件は B-01 の 8 種（すべて error） | `design/_models/cli-command.ts:498` | 実行（19 / 0） | `speckeeper.cli-command.cmdSpecMatchesImplementation`（B-01 と同じ 1 つの不変条件。9 章） |
| C-02 | `TestRefModel.externalChecker`（`verifyTests`） | test-ref | 1 件（仕様ごと） | error: テストファイルが 0 件（`source.path` に一致しない）／`testCasePatterns` が一致しない／結果ファイルのテストが失敗。warning: 仕様の ID（`verifiesRequirements`）がテストの `describe`・`it`・`test` の題に無い／結果ファイルが読めない／結果ファイルに該当の ID が無い | `design/_models/test-ref.ts:164`（`src/core/dsl/test-verification.ts` の `verifyTests`） | 実行（46 / 6 warning） | `speckeeper.test-ref.testSourceHasNoError`（error）・`speckeeper.test-ref.testSourceHasNoWarning`（warning）。利用者の Leaf `Speckeeper.testErrors`・`Speckeeper.testWarnings` |

### 2.4 D: coverageChecker（4 件）

`check --coverage` が `runAllCoverageChecks` から実行する（`src/cli/check.ts:447`）。1 モデルにつき 1 つの結果（総数・カバー済み・未カバー・割合）を返し、割合が閾値（既定 80%）を下回ると失敗とする（G-07）。`nonfunctional-requirement` と `constraint` は、継承した `coverageChecker` を `undefined` で削除する（`design/_models/requirement.ts:214`、`design/_models/requirement.ts:223`）ため、実行しない。

| No | 検査の ID（関数名） | 対象のモデル | 実行の単位 | 失敗の条件 | ソース | 実行の結果 | Behavior |
|---|---|---|---|---|---|---|---|
| D-01 | `relationCoverage`（container → functional-requirement、`implements`） | container | 仕様全体 | functional-requirement の仕様のうち、container のいずれの `implements` の対象にもならない物が有る。カバー率が閾値（既定 80%）を下回ると失敗 | `design/_models/architecture.ts:216`（`src/core/dsl/checkers.ts:154`） | 実行（66 / 未カバー 1: FR-1104、98%） | `speckeeper.functional-requirement.implementedByContainer`（`inverseRelations.implementingContainers`。機能要件にだけ置く。8 章） |
| D-02 | `relationCoverage`（functional-requirement → usecase、`satisfies`、接頭辞 `UC-`） | functional-requirement | 仕様全体 | `UC-` で始まる usecase のうち、functional-requirement のいずれの `satisfies` の対象にもならない物が有る | `design/_models/requirement.ts:166`（`src/core/dsl/checkers.ts:154`） | 実行（7 / 未カバー 0、100%） | `speckeeper.usecase.satisfiedByFunctionalRequirement`（`inverseRelations.satisfyingFunctionalRequirements`。参照元は機能要件だけ） |
| D-03 | `EntityModel.coverageChecker`（entity → artifact、`traces`） | entity | 仕様全体 | `traces` で `ART-` で始まる対象を持たない entity が有る | `design/_models/concept-model.ts:151` | 実行（9 / 未カバー 0、100%） | `speckeeper.entity.documentedInArtifact`（`Std.anyMatches`） |
| D-04 | `TestRefModel.coverageChecker`（test-ref → requirement） | test-ref | 仕様全体 | `verificationMethod` が `test` の `acceptanceCriteria` のうち、いずれの `testCasePatterns` の `acceptanceCriteriaId` にもならない物が有る。3 つの requirement モデルが登録に無い場合は例外で停止する | `design/_models/test-ref.ts:242` | 実行（233 / 未カバー 0、100%） | `speckeeper.design.testsCoverAcceptanceCriteria`（仕様全体の検査。利用者の Leaf `Speckeeper.untestedCriteria`） |

### 2.5 E: deepValidation（定義 0 件、エンジン 4 件）

`design/_models` の各モデルは `deepValidation` を定義しない（0 件）。`check` のエンジン側に、`deepValidation` を実行する関数が有る。

| No | 関数名 | 対象のモデル | 実行の単位 | 失敗の条件 | ソース | 実行の結果 | Behavior |
|---|---|---|---|---|---|---|---|
| E-01 | `runDeepValidation` | `deepValidation` を定義するモデル（本リポは 0 件） | 1 件（仕様ごと、走査結果が有る物） | 規則が `mapper` も `constraints` も宣言しない場合に例外で停止する | `src/core/global-scanner.ts:514` | 実行されない（`sources` が 0 件） | 対応なし（11 章。`deepValidation` を定義するモデルが 0 件） |
| E-02 | `validateConstraints` | 同上 | 1 件（制約ごと） | `constraint.holds` が偽（severity が `warning` なら warning、他は error）。照合先のオブジェクトが無い場合は error | `src/core/global-scanner.ts:567` | 実行されない | 対応なし（11 章。`deepValidation` を定義するモデルが 0 件） |
| E-03 | `validateOpenAPIDeep` | 同上（`openapi` の走査結果） | 1 件 | すべて warning: メソッドの相違／パラメータが無い・型の相違／レスポンスのプロパティが無い・型の相違 | `src/core/global-scanner.ts:598` | 実行されない | 対応なし（11 章。`deepValidation` を定義するモデルが 0 件） |
| E-04 | `validateDDLDeep` | 同上（`ddl` の走査結果） | 1 件 | すべて warning: 列が無い／`checkTypes` が真のとき型の相違 | `src/core/global-scanner.ts:680` | 実行されない | 対応なし（11 章。`deepValidation` を定義するモデルが 0 件） |

### 2.6 F: runDesignLint の組み込みの検査（10 件）

`speckeeper lint` が各モデルの検査の後に `runDesignLint` で実行する（`src/core/design-lint.ts:89`）。ID の定義は `COMMON_LINT_RULES`（`design-lint.ts:33`）と `REVIEW_LINT_RULES`（`src/review/gate.ts:16`）である。

| No | 検査の ID | 実行の単位 | 重大度 | 失敗の条件 | ソース | 実行の結果 | Behavior |
|---|---|---|---|---|---|---|---|
| F-01 | `id-unique` | ID ごと（仕様全体） | error | 同じ ID を 2 件以上の仕様が宣言する | `src/core/design-lint.ts:110` | 実行（243 ノード / 0） | ssot-contracts の ID の検査（`validate` の `kind: identity`。全モデルが共通の親 `speckeeper.element` の子のため、全体で一意） |
| F-02 | `ref-exists` | 関係ごと | error | 関係の対象が、どのモデルにも宣言されていない | `src/core/design-lint.ts:138` | 実行（317 関係 / 0） | ssot-contracts の Relation の解決（`validate` の `kind: relation`。種別ごとの Relation の参照先は `speckeeper.element`） |
| F-03 | `relation-level` | 関係ごと（宣言済みの対象で、種別が `RELATION_TYPES` に有る物） | error | 自己参照／対象のレベルが種別の `allowedTargetLevels` に無い／レベルの方向が `levelRule`（`source>target`・`source>=target`・`same`）に反する。どちらかのモデルにレベルが無い関係は、自己参照以外を検査しない | `src/core/design-lint.ts:170`（`src/core/relation.ts:184`） | 実行（317 / 0） | `speckeeper.element.relationLevel`（利用者の Leaf `Speckeeper.levelProblems`） |
| F-04 | `relation-cycle` | 関係ごと（`propagation` が `both` でない物） | error | 一方向の関係が循環する（循環を閉じる関係ごとに 1 件。経路を記載） | `src/core/design-lint.ts:197`（`src/core/relation.ts:262`） | 実行（293 / 0） | `speckeeper.design.acyclic`（仕様全体の検査。利用者の Leaf `Speckeeper.cycleSources`） |
| F-05 | `orphan` | ノードごと（仕様全体） | info | どの関係にも、参照元としても参照先としても現れない | `src/core/design-lint.ts:212` | 実行（243 ノード / 75） | `speckeeper.element.noOrphan` |
| F-06 | `phase-tbd` | 具体化スロット（`concretizationSlots`）ごと | error | ゲートの phase が期限の phase 以降で、スロットが未解決（TBD） | `src/core/design-lint.ts:238` | `--phase` 無し・設定の phase 無しでは実行されない。`--phase OPS` では実行されるが、対象のスロットが 0 件（0 / 0） | 対応なし（11 章。Zod の schema が `concretizationSlots` を除くため、speckeeper でも到達できない） |
| F-07 | `REVIEW-001` | レビューの対象ごと | 設定（`gate.stale`） | 判定の記録が無い、または記録が古い（packet のハッシュの相違、または `judgeChange` が `stale` で判定者が変わった） | `src/review/gate.ts:43`（`src/review/checks.ts:191`） | 実行されない（`review` の設定が無く、モデルの `reviewChecks` も 0 件のため、レビューのゲートを組み立てない） | 対応なし（11 章。`review` の設定が無く、モデルの `reviewChecks` が 0 件） |
| F-08 | `REVIEW-004` | レビューの対象ごと | warning | 記録の判定者が、設定の判定者と異なる（`gate.judgeChange` が `warning` のとき） | `src/review/gate.ts:56` | 実行されない（F-07 と同じ） | 対応なし（11 章。`review` の設定が無く、モデルの `reviewChecks` が 0 件） |
| F-09 | `REVIEW-002` | 記録内の指摘ごと | 設定（`gate.openFindings`） | 記録に、`gate.blocking` の重大度で、状態が `open` の指摘が有る | `src/review/gate.ts:67` | 実行されない（F-07 と同じ） | 対応なし（11 章。`review` の設定が無く、モデルの `reviewChecks` が 0 件） |
| F-10 | `REVIEW-003` | 記録ごと | warning | 記録の check が宣言されていない、または対象が選ばれていない | `src/review/gate.ts:78` | 実行されない（F-07 と同じ） | 対応なし（11 章。`review` の設定が無く、モデルの `reviewChecks` が 0 件） |

### 2.7 G: check.ts の検査（9 件）

`speckeeper check` と `speckeeper check --coverage` の `check.ts` が、結果（`CheckResult`）を積む箇所の一覧である。

| No | 検査 | 実行の単位 | 重大度 | 失敗の条件 | ソース | 実行の結果 | Behavior |
|---|---|---|---|---|---|---|---|
| G-01 | 指定した型の走査元の存在 | コマンドごと | error | `check <type>` の型を持つ `sources` が 0 件（`all` を除く） | `src/cli/check.ts:107` | `check` では実行されない（型の指定が無い）。`check openapi` では実行され、error を出して終了コード 1 | 対応なし（11 章。speckeeper の CLI の実行の仕組み） |
| G-02 | 全体走査の診断 | 診断ごと | 診断の重大度 | 走査元の scanner が無い（warning）／走査元のファイルが無い（error）／ファイルの読み込み失敗（error）／scanner の例外（error） | `src/cli/check.ts:125`（`src/core/global-scanner.ts:399`） | 実行されない（`sources` が 0 件） | 対応なし（11 章。speckeeper の CLI の実行の仕組み） |
| G-03 | deep validation の結果 | 仕様ごと（走査結果が有る物） | error・warning | E-01〜E-04 の結果が 1 件以上 | `src/cli/check.ts:146` | 実行されない（`sources` が 0 件） | 対応なし（11 章。speckeeper の CLI の実行の仕組み） |
| G-04 | 走査で見つからない仕様 | 仕様ごと | warning | 仕様の ID がどの走査元にも無い（推移的カバレッジで覆われる物を除く） | `src/cli/check.ts:181` | 実行されない（`sources` が 0 件） | 対応なし（11 章。speckeeper の CLI の実行の仕組み） |
| G-05 | 外部ファイルの存在 | 仕様ごと（`sourcePath` を返す物） | error | `sourcePath` のファイルが存在しない | `src/cli/check.ts:377` | 実行（65 / 0。cli-command 19 件と test-ref 46 件） | 対応なし（11 章。speckeeper の CLI の実行の仕組み） |
| G-06 | 外部検査の結果 | 仕様ごと | error・warning | C-01・C-02 の結果が 1 件以上 | `src/cli/check.ts:393` | 実行（65 / 6 warning。内訳は C-02） | 対応なし（11 章。speckeeper の CLI の実行の仕組み） |
| G-07 | カバレッジの未カバー項目 | モデルごと | warning（結果の成否は `割合 >= 閾値`） | 未カバーの項目が有る（10 件まで報告）。割合が閾値を下回ると失敗 | `src/cli/check.ts:209` | 実行（4 モデル。割合は 98%・100%・100%・100%） | 項目ごとの未カバーは D-01〜D-04 の各 Behavior（warning）。割合と閾値の判定は `speckeeper.design.coverageAboveThreshold`（error。閾値は Instance の `coverageThreshold`） |
| G-08 | 推移的カバレッジ | 仕様全体 | error | `coverage.transitiveRelations` が設定され、割合が閾値を下回る | `src/cli/check.ts:236`（`computeTransitiveCoverage`、`check.ts:306`） | 実行されない（`coverage.transitiveRelations` が未設定） | 対応なし（11 章。speckeeper の CLI の実行の仕組み） |
| G-09 | モデルごとのカバレッジの収集 | モデルごと | （D-01〜D-04 を実行） | `coverageChecker` を持つモデルの `checkCoverage` を実行する | `src/cli/check.ts:458`（`runAllCoverageChecks`、`check.ts:447`） | 実行（4 モデル） | 対応なし（11 章。speckeeper の CLI の実行の仕組み） |

## 3. モデル別の有効な検査

| モデル ID | レベル | 仕様の件数 | lintRules（A） | lintAll の追加（B） | externalChecker（C） | coverageChecker（D） |
|---|---|---|---|---|---|---|
| functional-requirement | L1 | 66 | A-01〜A-04 | | | D-02 |
| nonfunctional-requirement | L1 | 17 | A-01〜A-04 | | | 継承を削除 |
| constraint | L1 | 4 | A-01〜A-04 | | | 継承を削除 |
| usecase | L0 | 7 | A-11、A-12 | | | |
| actor | L0 | 6 | A-10 | | | |
| term | L0 | 20 | A-13、A-14 | | | |
| entity | L2 | 9 | A-18 | | | D-03 |
| actor-component | L2 | 4 | A-05 | | | |
| external-system | L2 | 4 | A-05 | | | |
| container | L2 | 10 | A-05 | | | D-01 |
| boundary | L2 | 3 | なし | | | |
| layer | L2 | 4 | なし | | | |
| relation | L2 | 16 | A-06 | | | |
| artifact | L3 | 4 | A-07〜A-09 | | | |
| directory-entry | L3 | 4 | A-15〜A-17 | | | |
| cli-command | L3 | 19 | A-19〜A-21 | B-01〜B-03 | C-01 | |
| test-ref | L3 | 46 | A-22〜A-25 | | C-02 | D-04 |

全モデルの仕様の件数が 1 件以上であり、A の 25 件はすべて実行される。実行されない検査は、2 章の「実行の結果」に「実行されない」と記載した E-01〜E-04、F-06（phase を指定しない場合）、F-07〜F-10、G-01（型を指定しない場合）、G-02〜G-04、G-08 である。

## 4. 実行の結果（実測）

実測の環境: `git archive 28c5f3e` で展開した一時のディレクトリで、speckeeper の CI（`.github/workflows/ci.yml`）と同じ `box run --net --mount <展開先> npm ci --legacy-peer-deps --ignore-scripts` を実行して依存を導入し（`@opentelemetry/api` は lockfile のとおり 1.10.0）、`node_modules/.bin/tsx src/cli/index.ts <コマンド>` で実行した。フラグを付けない `npm ci` は、`@opentelemetry/core` などの peer 依存が `<1.10.0` を要求するため `EUSAGE` で成功しない。フラグを付けない `npm install` で導入した場合（`@opentelemetry/api` が 1.9.1 に解決される）にも同じ実測を行い、6 コマンドの出力と各検査の対象件数は、CI と同じ手順の結果と完全に一致した。`test-results/` は git の管理外のため展開先に無く、C-02 の「結果ファイルが読めない」が 4 件出る（`TEST-003`・`TEST-004`・`TEST-018`・`TEST-019`）。

| コマンド | 終了コード | 出力の要約 |
|---|---|---|
| `speckeeper lint` | 0 | `Loaded: 17 models`、`✓ No issues found`（info は非表示） |
| `speckeeper lint --strict --format json` | 0 | errors 0、warnings 0、infos 126。内訳: `orphan` 75、`has-rationale` 50、`test-has-patterns` 1 |
| `speckeeper lint --phase OPS --format json` | 0 | errors 0、warnings 0、infos 126（phase を指定しても、具体化スロットが 0 件のため `phase-tbd` は 0 件） |
| `speckeeper check` | 0 | 0 errors、6 warnings（`TEST-004` の `FR-300` と `TEST-026` の `FR-106` がテストの題に無い、結果ファイルが読めない 4 件） |
| `speckeeper check openapi` | 1 | `No source of type "openapi" is configured, so nothing would be checked (configured: none)`（G-01） |
| `speckeeper check --coverage` | 0 | `Container → functional-requirement` 65/66（98%）、`Entity → artifact` 9/9、`Functional Requirement → usecase` 7/7、`TestRef → requirement` 233/233。`✓ All coverage checks passed (≥80%)` |

検査ごとの対象件数は、`speckeeper` の `loadConfig`・`getLintRules`・`getCoverageChecker`・`getExternalSourcePath`・`buildReferenceGraph` を直接呼ぶ一時のスクリプトで測った（2 章の `対象件数 / 該当件数`）。設定は `sources` 0 件、`review` 未設定、`lint.phaseGate` 未設定、`coverage` 未設定である。`has-rationale` の該当 50 件と `lint` の出力の内訳は一致する。

## 5. 一覧の行の数と、ソースの定義の数の照合

2 章の行の数と、ソースの検査の定義の数を、次のコマンドで照合した（作業の場所は speckeeper のリポの `28c5f3e`）。

```bash
M=design/_models
echo "A helper: $(grep -hoE '(requireField|arrayMinLength|childIdFormat|idFormat)<' $M/*.ts | wc -l)"   # 14
echo "A inline: $(grep -h '^      id: ' $M/*.ts | wc -l)"                                               # 11  → A = 25
echo "B: $(grep -c "ruleId: 'cmd-" $M/cli-command.ts)"                                                  # 3
echo "C: $(grep -h 'protected externalChecker' $M/*.ts | wc -l)"                                        # 2
echo "D: $(grep -h 'protected coverageChecker' $M/*.ts | grep -vc 'undefined;')"                        # 4
echo "deepValidation in models: $(grep -c 'deepValidation' $M/*.ts | awk -F: '{s+=$2} END{print s}')"   # 0
echo "reviewChecks in models: $(grep -c 'reviewChecks' $M/*.ts | awk -F: '{s+=$2} END{print s}')"       # 0
echo "E: $(grep -cE '^function validate(Constraints|OpenAPIDeep|DDLDeep)\(|^export function runDeepValidation\(' src/core/global-scanner.ts)"  # 4
echo "F common: $(grep -c 'ruleId: COMMON_LINT_RULES\.' src/core/design-lint.ts)"                       # 6
echo "F review: $(grep -c 'ruleId: REVIEW_LINT_RULES\.' src/review/gate.ts)"                            # 4  → F = 10
echo "G: $(grep -c 'results.push(' src/cli/check.ts)"                                                    # 9
```

一覧の側の行の数は、このリポの worktree で次のコマンドにより数える。

```bash
for g in A B C D E F G; do echo "$g: $(grep -c "^| $g-[0-9][0-9] " docs/speckeeper-parity.md)"; done
```

| 区分 | ソースの定義の数 | 一覧の行の数 | 一致 |
|---|---|---|---|
| A | 25（14 + 11） | 25 | 一致 |
| B | 3 | 3 | 一致 |
| C | 2 | 2 | 一致 |
| D | 4（削除の 2 件を除く） | 4 | 一致 |
| E | 4（モデルの定義は 0） | 4 | 一致 |
| F | 10（6 + 4） | 10 | 一致 |
| G | 9 | 9 | 一致 |
| 合計 | 57 | 57 | 一致 |

## 6. 一覧の対象外の検査（参考）

| 検査 | 内容 | ソース |
|---|---|---|
| スキーマの検証 | 設定の読み込み時に、各仕様をモデルの zod スキーマで検証する。不一致は例外で停止し、`lint`・`check` の結果には現れない | `src/core/model.ts:1043` |
| モデルの解決 | YAML の `model` が登録に無い場合は例外で停止する | `src/core/model.ts:1026` |
| 設定の検証 | `resolveReviewSetup` が、`review.timeoutSeconds` が正の数でない場合などに `ReviewConfigError` を出す。`review` の設定が無く `reviewChecks` も 0 件のため、本リポでは実行されない | `src/review/checks.ts:67` |

## 7. 所見（段階 8 の本体で設計する論点）

- cli-command の仕様と実装の照合（`checkCLICommand`、`design/_models/cli-command.ts:260`）は、`lint`（B-01 `cmd-spec-impl-mismatch`）と `check`（C-01 の `externalChecker`）の 2 経路で同じ関数を実行している。ssot-contracts の Contract の Behavior へ移行する際に、Behavior を 1 つにするか、2 つのコマンドの出力の同等性をどう扱うかを、段階 8 の本体で設計する。

## 8. ssot-contracts の Contract による記述

speckeeper の 17 モデル（`design/_models`）を、`ssot/contracts/` の 21 の Contract で記述した。`validate` を実行する設定は `ssot.config.yaml`、Instance は `ssot/instances/` である。

| Contract | 親 | speckeeper のモデル | level | 検査（A〜D・F の行） |
|---|---|---|---|---|
| `speckeeper.element` | なし | 全モデルの共通 | （子が定める） | F-03 `relationLevel`、F-05 `noOrphan`、集約への所属の保証 `memberOfDesign` |
| `speckeeper.design` | なし | なし（仕様全体の集約） | なし | F-04 `acyclic`、D-04 `testsCoverAcceptanceCriteria`、B-03 `implementedCommandsHaveSpecs` |
| `speckeeper.requirement` | `element` | 要件の共通の親（抽象） | L1 | A-01・A-02・A-04（A-03 は抽象の Behavior） |
| `speckeeper.functional-requirement` | `requirement` | `functional-requirement` | L1 | A-03（接頭辞 FR）、D-01 |
| `speckeeper.nonfunctional-requirement` | `requirement` | `nonfunctional-requirement` | L1 | A-03（接頭辞 NFR） |
| `speckeeper.constraint` | `requirement` | `constraint` | L1 | A-03（接頭辞 CR） |
| `speckeeper.usecase` | `element` | `usecase` | L0 | A-11・A-12、D-02 |
| `speckeeper.actor` | `element` | `actor` | L0 | A-10 |
| `speckeeper.term` | `element` | `term` | L0 | A-13・A-14 |
| `speckeeper.entity` | `element` | `entity` | L2 | A-18、D-03 |
| `speckeeper.component` | `element` | アーキテクチャの要素の共通の親 | L2 | A-05 |
| `speckeeper.actor-component` | `component` | `actor-component` | L2 | A-05（継承） |
| `speckeeper.external-system` | `component` | `external-system` | L2 | A-05（継承） |
| `speckeeper.container` | `component` | `container` | L2 | A-05（継承） |
| `speckeeper.boundary` | `element` | `boundary` | L2 | なし（speckeeper でも `lintRules` が空） |
| `speckeeper.layer` | `element` | `layer` | L2 | なし（同上） |
| `speckeeper.arch-relation` | `element` | `relation` | L2 | A-06 |
| `speckeeper.artifact` | `element` | `artifact` | L3 | A-07・A-08・A-09 |
| `speckeeper.directory-entry` | `element` | `directory-entry` | L3 | A-15・A-16・A-17 |
| `speckeeper.cli-command` | `element` | `cli-command` | L3 | A-19・A-20・A-21、B-01・B-02（C-01） |
| `speckeeper.test-ref` | `element` | `test-ref` | L3 | A-22〜A-25、C-02 |

設計の要点は次のとおりである。

- 全モデルの共通の親 `speckeeper.element` が、`id`・`level`・関係の種別ごとの配列（`<種別>Targets`。10 種）を持つ。speckeeper の汎用の関係 `relations: [{ type, target, description }]` は、変換で種別ごとの配列にする（`description` は `relationNotes` に写す）。種別ごとの Relation の参照先は `speckeeper.element` で、親を参照先とする Relation は全モデルの Instance を参照できる（仕様案 5.6）。逆方向の Relation（`<種別>Sources`）も同じ形で持つ。
- ID の一意性（F-01）は、全モデルが `speckeeper.element` の子のため、継承の根が同じ系統の ID の一意性（`validate` の `kind: identity`）で全モデルにまたがって判定される。参照の整合性（F-02）は、種別ごとの Relation の未解決（`kind: relation`）で判定される。
- `level` は各モデルの Contract の Schema の `const` で定め、変換が Instance にも書く。関係のレベルの規則（F-03）は、利用者の Leaf `Speckeeper.levelProblems` が持つ（speckeeper の `RELATION_CONSTRAINTS`）。
- 仕様全体の検査（F-04・D-04・B-03・G-07 の割合と閾値の判定）は、1 つの Instance の Behavior が直接の隣しか見えないため、集約の Instance（`speckeeper.design`、ID は `design`）の不変条件で表す。集約の Instance は変換のスクリプトが生成し、手で保守しない。集約に載せ忘れた要素が検査から黙って漏れることは、`speckeeper.element.memberOfDesign`（集約から参照されていること）が防ぐ。この不変条件は ssot-contracts の側の追加であり、speckeeper に対応する検査は無い。
- 外部のファイルを読む検査（B-01・B-02・B-03・C-01・C-02）は、利用者の Leaf（`ssot/leaves/speckeeper.ts`）が speckeeper の処理（TypeScript の AST による `src/generated/program.ts` の解析、`cli-contract.yaml` の照合、テストのファイルと結果の JSON の検査）を再実装する。`validate` は、speckeeper のリポの展開（28c5f3e）を作業ディレクトリとして実行する。Leaf は `typescript` と `yaml` を作業ディレクトリのプロジェクトから読み込む。
- 検査の重大度（error・warning・info）は、不変条件の `severity`（docs/severity.md）で表す。値は 2 章の「重大度」の列である（`severity` を書かない不変条件は error）。継承する不変条件（`reqIdFormat`）は、親の宣言と各子の実装が同じ値を書く。

## 9. cli-command の検査が 2 経路で実行される件

speckeeper は、同じ `checkCLICommand` を、`lint`（`CLICommandModel.lintAll` の `cmd-spec-impl-mismatch`。B-01）と `check`（`externalChecker`。C-01）の 2 経路で実行する。ssot-contracts では 1 つの不変条件 `speckeeper.cli-command.cmdSpecMatchesImplementation` で表し、B-01 と C-01 の 2 つの検査をこの 1 つに対応させた。speckeeper の `check` の出力にはルールの ID が無く、`lint` の `cmd-spec-impl-mismatch` と同じ違反であるため、比較の key は `cmd-spec-impl-mismatch|<コマンドの ID>` の 1 つである。

## 10. Zod の schema が先に拒否する検査（到達不能）

A-01（`acceptanceCriteria-min-1`）・A-07（`has-purpose`）・A-08（`artifact-id-format`）・A-15（`has-description`。ディレクトリ）・A-22（`verifiesRequirements-min-1`）は、同じ条件を speckeeper のモデルの Zod の schema（`.min(1)`・`.regex(...)`）が先に拒否する。speckeeper は、仕様データの読み込みで例外を投げて停止し、`lint` の検査には到達しない。

ssot-contracts では、同じ条件を Contract の Schema（`minItems`・`minLength`・`pattern`）が拒否し（`kind: schema`）、不変条件は Schema に違反しない Instance にだけ実行する。このため、不変条件の側も、Schema の違反と同時には現れない。対応する Behavior は、speckeeper の `lintRules` と同じ条件の宣言として置いた。試験の比較は、両者の違反を `schema|<仕様の ID>` として照合する（mutation `a01`・`a07`・`a08`・`a15`・`a22`）。

## 11. 対応なしの検査と根拠

次の行は、対応する Behavior を持たない。いずれも、speckeeper の `design/` で対象が 0 件、または speckeeper の CLI の実行の仕組みである。対象が 0 件であることの実測は、4 章の出力（`speckeeper lint`・`check`・`check --coverage` の実行と、検査ごとの対象件数）である。

| 行 | 対応なしの理由 | 根拠（実測） |
|---|---|---|
| E-01〜E-04 | `design/_models` の全モデルが `deepValidation` を定義しない（0 件）。エンジンの関数は、設定の `sources` の走査結果を入力とする | `grep -c deepValidation design/_models/*.ts` の合計が 0（5 章）。`probe` の `sources` が 0 件で、2 章の E の行は「実行されない」 |
| F-06（`phase-tbd`） | 具体化スロット（`concretizationSlots`）は、どのモデルの Zod の schema にも無く、speckeeper の読み込みで除かれる。ゲートの phase は `--phase` の指定で、ssot-contracts に対応する指定が無い | 4 章の `lint --phase OPS` が 0 件。mutation `f06-phase-tbd`（未解決のスロットを足して `--phase OPS` で実行）の speckeeper の結果が、変更の無い仕様と同じ（試験 `AC3`） |
| F-07〜F-10 | レビューのゲート（`REVIEW-001`〜`REVIEW-004`）は、`review` の設定とモデルの `reviewChecks` を入力とする | `design/_models` の `reviewChecks` が 0 件（5 章）。4 章の設定の実測で `review` が未設定 |
| G-01〜G-06・G-08・G-09 | `check`・`check --coverage` の実行の仕組み（走査元の指定、走査の診断、外部ファイルの存在、結果の集計、終了コード）。検査の対象の仕様データを持たない | G-01 は 4 章の `check openapi`（走査元が無い）の実行。G-02〜G-04 は `sources` が 0 件、G-08 は `coverage.transitiveRelations` が未設定で実行されない。G-05・G-06 の内容は C-01・C-02 の Leaf が行い、G-09 の内容は D の各不変条件が行う。G-07 は対応する（12 章） |

## 12. 違反の ID の対応表

比較は、speckeeper の `lint --strict --format json`・`check`・`check --coverage` の全ての項目と、`validate` の違反を、`<検査の ID>|<ID>|<重大度>` の組で照合する（`test/support/speckeeper-compare.ts`。下の表の「比較の key」は重大度を省略して書く）。重大度は、`lint --strict --format json` と `check` の各項目の `severity`、`check --coverage` の未カバーの項目は warning（G-07）である。ssot-contracts の側は `validate --strict` の違反の `severity`（不変条件の `severity`。Schema・ID・Relation の違反は error）である。終了コードは、`lint` が報告する検査の違反だけを対象に、`validate --strict` の規則（error は常に、warning は `--strict` で、info は失敗にしない）で求めた値と、`lint --strict` の終了コードを照合する。`<ID>` は、違反した Instance の ID、または仕様全体の検査では理由が挙げる要素・項目の ID である。

| speckeeper の検査 | 行 | 重大度 | ssot-contracts の側 | 比較の key |
|---|---|---|---|---|
| `has-rationale` ほか A の各検査 | A-01〜A-25 | 2 章の「重大度」の列 | 各 Contract の同名の Behavior（2 章の Behavior の列）。名前の対応は `RULE_OF_BEHAVIOR` | `<検査の ID>\|<Instance の ID>` |
| `cmd-spec-impl-mismatch`（`lint`）と `check` の `externalChecker`（cli-command） | B-01・C-01 | error | `cmdSpecMatchesImplementation`（1 つの不変条件。9 章） | `cmd-spec-impl-mismatch\|<コマンドの ID>` |
| `cmd-spec-contract-mismatch` | B-02 | error | `cmdSpecMatchesContract` | `cmd-spec-contract-mismatch\|<コマンドの ID>` |
| `cmd-impl-without-spec` | B-03 | error | `speckeeper.design.implementedCommandsHaveSpecs`（理由が挙げるコマンドの名前） | `cmd-impl-without-spec\|<コマンドの名前>` |
| `check` の `externalChecker`（test-ref）の error | C-02 | error | `testSourceHasNoError` | `test-source-error\|<テスト参照の ID>` |
| `check` の `externalChecker`（test-ref）の warning | C-02 | warning | `testSourceHasNoWarning` | `test-source-warning\|<テスト参照の ID>` |
| 網羅率が閾値（`coverage.threshold`、既定 80%）を下回る（`check --coverage` が終了コード 1） | G-07 | error | `design.coverageAboveThreshold`（4 つの網羅の検査の割合。閾値は Instance の `coverageThreshold`） | `coverage-threshold\|design` |
| Container の `coverageChecker`（未カバーの機能要件） | D-01 | warning | `functional-requirement.implementedByContainer` | `coverage-container\|<機能要件の ID>` |
| 機能要件の `coverageChecker`（未カバーのユースケース） | D-02 | warning | `usecase.satisfiedByFunctionalRequirement` | `coverage-functional-requirement\|<ユースケースの ID>` |
| Entity の `coverageChecker` | D-03 | warning | `entity.documentedInArtifact` | `coverage-entity\|<エンティティの ID>` |
| TestRef の `coverageChecker`（未カバーの受け入れ基準） | D-04 | warning | `design.testsCoverAcceptanceCriteria`（理由が挙げる受け入れ基準の ID） | `coverage-test\|<受け入れ基準の ID>` |
| `id-unique` | F-01 | error | `validate` の `kind: identity` | `id-unique\|<ID>` |
| `ref-exists` | F-02 | error | `validate` の `kind: relation` | `ref-exists\|<関係の元の ID>` |
| `relation-level` | F-03 | error | `element.relationLevel` | `relation-level\|<関係の元の ID>` |
| `relation-cycle` | F-04 | error | `design.acyclic`（理由が挙げる、循環を閉じる関係の元の要素の ID） | `relation-cycle\|<関係の元の ID>` |
| `orphan` | F-05 | info | `element.noOrphan` | `orphan\|<ID>` |
| 読み込み時の Schema の検査（Zod） | A-01・A-07・A-08・A-15・A-22 | 読み込みの失敗 | `validate` の `kind: schema` | `schema\|<仕様の ID>` |

## 13. 親の coverageChecker を子が削除する 2 件（NonFunctionalRequirement・Constraint）

speckeeper の `RequirementModelBase`（`design/_models/requirement.ts:166`）は `coverageChecker`（機能要件が満たすユースケースの網羅）を持ち、`FunctionalRequirementModel` はこれを引き継ぐ。`NonFunctionalRequirementModel`（`design/_models/requirement.ts:214`）と `ConstraintModel`（`design/_models/requirement.ts:223`）は、フィールドの再代入（`coverageChecker = undefined`）で親の検査を削除する。ssot-contracts では、子が親の不変条件を削除・無効化・緩和する手段が無い（仕様案 5.5）ため、この削除は表せない。

表し方は次のとおりである。網羅性の不変条件を、親 `speckeeper.requirement` に置かず、それを要する側にだけ置く。

- D-02（機能要件が satisfies で参照するユースケースの網羅）: ユースケースの Contract `speckeeper.usecase` に不変条件 `satisfiedByFunctionalRequirement` を置き、参照元を機能要件（`speckeeper.functional-requirement`）だけにする（`inverseRelations.satisfyingFunctionalRequirements` の `source`）。非機能要件・制約は参照元に含めない。
- D-01（コンテナが implements で参照する機能要件の網羅）: 機能要件の Contract `speckeeper.functional-requirement` に不変条件 `implementedByContainer` を置く。親の `speckeeper.requirement` には置かないため、非機能要件・制約は、この検査を持たない。

試験は、非機能要件・制約の Instance が、これらの網羅の違反の対象にならないことと、機能要件の Instance が対象になることを、mutation `d01`・`d02` の比較（機能要件を足すと違反が出る）と、解決済みの Contract の確認（`speckeeper.nonfunctional-requirement`・`speckeeper.constraint` が網羅の Behavior を持たない）で確認する。

## 14. 差異と制約

- 重大度は不変条件の `severity` で表し、比較の key に含める（12 章）。`check --coverage` の未カバーの項目は、speckeeper が項目ごとの重大度を持たず、結果の成否を割合と閾値（`coverage.threshold`、既定 80%）で決めるため、warning として扱う（G-07）。割合と閾値による成否は、集約の Instance `speckeeper.design` の不変条件 `coverageAboveThreshold`（error。閾値は Instance の `coverageThreshold`。speckeeper の設定の値で、スナップショットは設定を持たないため既定の 80）で表し、比較の key `coverage-threshold|design|error` と、speckeeper の終了コード（網羅率を閾値未満にした mutation `e01-coverage-threshold` で 1）で照合する。`check` の終了コード（warning は失敗にしない）は、`validate`（`--strict` 無し）が同じ規則で 0 を返すことを、変更の無い設計データについてだけ照合する。`lint` を `--strict` 無しで実行した結果は取得していない。
- `speckeeper.directory-entry` の `children` は再帰の構造で、JSON Schema が再帰を表せないため、深さ 4 までの Schema を展開する。変換は、これより深い入れ子を拒否する。
- コマンドのパラメータの `default` は、型の union（文字列・数値・真偽値）を Contract の Schema が表せないため、変換が文字列にして持つ。speckeeper の照合は `String(default)` どうしの比較で、結果は変わらない。
- 関係の参照先が 1 件でも未解決の Instance は、その要素に対する `relationLevel` と `noOrphan` を実行しない（未解決は `kind: relation` の違反として別に報告される）。speckeeper は、未解決の参照を除いた関係について `relation-level` を検査する。仕様データが整合している限り、結果は同じである。
- 外部のファイルを読む Leaf は、`test-results/all.json`（git の管理外）が無い環境を前提にする。`TEST-003`・`TEST-004`・`TEST-018`・`TEST-019` の「結果のファイルが読めない」が `check` の warning として 4 件出る（4 章と同じ）。
- テストのファイルの検査は、リテラルのパスと `fs.globSync` で展開できる glob を対象にする（speckeeper の独自の glob の実装とは、構文の範囲が異なる。`design/` が使うのはリテラルのパスだけ）。

## 15. 期待値と Instance の再生成の手順

speckeeper の結果（`test/fixtures/speckeeper/expected/`）は、speckeeper の 28c5f3e の展開先（`npm ci --legacy-peer-deps --ignore-scripts` で依存を導入した物）で、次のコマンドで取得する（CI は speckeeper を実行しないため、取得した結果を commit している）。

```bash
npm run build && npx tsc -p tsconfig.test.json
node build/test/test/support/speckeeper-capture.js --speckeeper <speckeeper の展開先> --work <空のディレクトリ> --out test/fixtures/speckeeper/expected
```

変換した Instance（`ssot/instances/`）は、次のコマンドで再生成する。入力は、speckeeper の `design/` の snapshot（`test/fixtures/speckeeper/source/`。`git show 28c5f3e:<path>` で得た内容）である。

```bash
node build/test/test/support/speckeeper-convert.js
```

文書の埋め込みの期待値（`test/fixtures/speckeeper/expected-render/`）は、speckeeper の 28c5f3e の展開先で `embedoc build` を実行した後の文書（`docs/framework_requirements_spec.md`・`docs/model_entity_catalog.md`）から、次のコマンドで取得する（17 章）。

```bash
node build/test/test/support/speckeeper-embeds.js <speckeeper の展開先>
```

model の登録の期待値（`test/fixtures/speckeeper/source/capture/models.json`。一覧表の入力ではなく、一覧の Instance との一致を確認する期待値）は、speckeeper の展開先で `node_modules/.bin/tsx test/support/speckeeper-capture-models.mjs > …/models.json` により取得する（スクリプトを展開先へ複製して実行する）。

mutation の一覧は `test/fixtures/speckeeper/mutations.json`、試験は `test/speckeeper.test.ts` である。

## 16. 検査の数と対応の行の数の照合

検査の数（1 章の行の数。5 章のソースの定義の数と一致する）と、対応の行の数を、次のコマンドで照合する。

```bash
grep -c '^| [A-G]-[0-9][0-9] ' docs/speckeeper-parity.md                      # 57（検査の数）
grep '^| [A-G]-[0-9][0-9] ' docs/speckeeper-parity.md | grep -vc '対応なし'     # 40（対応する Behavior または機構がある行）
grep '^| [A-G]-[0-9][0-9] ' docs/speckeeper-parity.md | grep -c '対応なし'      # 17（対応なしの行。11 章）
```

40 行は、A の 25・B の 3・C の 2・D の 4・F の 5（F-01〜F-05）・G の 1（G-07）である。17 行は、E の 4・F の 5（F-06〜F-10）・G の 8 である。40 と 17 の合計が 57 であり、どの検査も、対応の行か、理由と実測を持つ対応なしの行のどちらかに入っている。

## 17. 文書の埋め込み（`ci:generate`）の出力

speckeeper の CI の `ci:generate` は `embedoc build` で、`embeds/model-data.ts`（`model_data`）と `embeds/model-list.ts`（`models`）が、`design/` の仕様データを各モデルの renderer で `docs/` の `<!--@embedoc:...-->` の範囲に書き出す。ssot-contracts では、Renderer Contract と handlebars のテンプレートが、同じ範囲を同じバイト列で出力する（`test/speckeeper-render.test.ts`）。`embedoc build` を実行しても文書は変わらず（28c5f3e の展開先で実測。14 件の範囲を更新して差分 0 件）、文書の範囲の内容が renderer の出力である。

### 17.1 対象の埋め込み（9 件）

`framework_requirements_spec.md` と `model_entity_catalog.md` の `model_data`・`models` の範囲が対象である。`code_snippet`（ファイルの行の引用。モデルの出力ではない）は対象外である。

| 埋め込み（パラメータ） | 期待値のファイル（`expected-render/`） | Renderer Contract（`renderers/`） | operation の Behavior（`speckeeper.design`） |
|---|---|---|---|
| `model_data model="usecase" format="phase-workflow"` | `usecase-phase-workflow.md` | `usecase-phase-workflow.yaml` | `phaseWorkflow` |
| `model_data model="term" format="spec-terms" include="terms"` | `term-spec-terms.md` | `term-spec-terms.yaml` | `glossary` |
| `model_data model="requirement" format="spec-chapter"` | `requirement-spec-chapter.md` | `requirement-spec-chapter.yaml` | `specChapter` |
| `model_data model="requirement" format="nfr-chapter"` | `requirement-nfr-chapter.md` | `requirement-nfr-chapter.yaml` | `nfrChapter` |
| `model_data model="cli-command" format="ci-list"` | `cli-command-ci-list.md` | `cli-command-ci-list.yaml` | `ciList` |
| `model_data model="artifact" format="table"` | `artifact-table.md` | `artifact-table.yaml` | `artifactTable` |
| `model_data model="artifact" format="directory-tree"` | `artifact-directory-tree.md` | `artifact-directory-tree.yaml` | `directoryTree` |
| `model_data model="actor" format="list" include="human"` | `actor-list-human.md` | `actor-list-human.yaml` | `humanActors` |
| `models format="full-table"` | `models-full-table.md` | `models-full-table.yaml` | `speckeeper.model-catalog.modelTable` |

### 17.2 構成

- 入力は operation の Behavior の出力である。集約の Instance `speckeeper.design`（ID は `design`）の Relation（`usecases`・`actors`・`terms`・`artifacts`・`directoryEntries`・`functionalRequirements`・`nonfunctionalRequirements`・`commands`）の値を、利用者の Leaf `SpeckeeperDocs`（`ssot/leaves/speckeeper-docs.ts`）が、文書の順序・グループ（段階ごと、分類ごとの節、ID の順、CI の手順の順、木の枝の記号）に整える。文章の組み立て（見出し・箇条書き・表の罫線）は、handlebars のテンプレート（`ssot/renderers/*.md.hbs`）が行う。テンプレートに、業務の規則（どの要件がどの節に入るか、どのユースケースが対象か）は書かない。
- Renderer Contract の `input` は、operation の出力の JSON Schema（`additionalProperties: false`）で、Instance の 1 件分の出力を持つ配列（`minItems`・`maxItems` が 1）である。出力が Schema に合わない場合は `generate` が `render-invalid-input` で停止する（試験の負の対照）。
- `models` の一覧表の入力は、ssot-contracts の側の正本である Instance（`speckeeper.model-summary` の 17 件と集約 `speckeeper.model-catalog`。`ssot/models/`。手で保守する）である。Contract から導ける欄（`level`・`hasLint`・`hasExternalChecker`・`hasCoverageChecker`）は、`test/support/speckeeper-models.ts` の `modelDrift` が Contract の定義（Schema の `level` の `const`、モデル自身の検査・外部ファイルの検査・網羅の検査の Behavior の有無）から導いて照合し、Contract を変えて一覧がずれると試験が失敗する。`hasExporter` は Contract に対応が無く、照合しない。speckeeper の登録（`source/capture/models.json`）は、一覧の Instance と一致することを確認する期待値としてだけ使い、入力にしない。段階（L0 から L3）の順の並べ替えは、`modelTable` の Behavior が行う（speckeeper の登録の順は段階の順ではない）。
- `speckeeper.requirement` に `examples`・`seeAlso` を加えた（speckeeper の schema が持ち、機能要件の章が出力する。それまでの Contract は、検査に使わない欄として省いていた）。`speckeeper.design` の Schema と変換の出力は、上の Relation の ID の一覧を持つ。

### 17.3 比較と確認

- 期待値は、文書の範囲の内容に、最後の行の改行 1 つを加えた物である（embedoc は `<開始の記号>\n<内容>\n<終了の記号>` を書き、ssot-contracts の出力ファイルは最後の行を改行で終える）。`generate` が書いたファイルのバイト列が期待値と等しいことを、9 件それぞれで確認する。
- 同じプロジェクトでの 2 回目の `generate` は 9 件とも `unchanged`、`generate --check` は差分 0 件である。
- 負の対照（試験の中で、1 か所を変えて、出力が変わる埋め込みを確認する）: ユースケースの名前の変更はユースケースの埋め込みだけ、用語の定義の変更は用語集の埋め込みだけ、テンプレートの空白 1 つの削除と段階の順序の変更はユースケースの埋め込みだけを変える。Renderer Contract の `required` に存在しない欄を加えると、`render-invalid-input` で停止する。

### 17.4 制約

- 対象の仕様データが 0 件の場合に speckeeper が出力する `*No matching <モデル名> found*` は再現しない（設計データに該当が有る場合の出力だけが対象）。
- `model_data` の `category`・`phase`・`id`・`type` などの絞り込みのパラメータは、`design/` の文書が使う指定（9 件）だけを実装する。
- 一覧表の `Level` が無い model（登録の `level` が未定義）の並び（最後）は Behavior が持つが、設計データに該当が無いため、試験は対象にしない。
