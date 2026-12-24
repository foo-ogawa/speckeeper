# Behavior に移さずに残す処理

speckeeper の TypeScript のうち、ssot-contracts の Behavior（`kind: operation`・invariant）にせず、TypeScript に置いている処理の一覧です。保守する人向けの資料です。

共通の検査は `contracts/`、自己検査と文書の入力は `ssot/contracts/`、scaffold が書くファイルの描画は `renderers/scaffold/` にあります。生成物（`src/generated/`・`src/ssot/generated/`・`src/scaffold/generated/`・`ssot/behaviors/`）はこの一覧に含みません。

## 理由の区分

| 区分 | 理由 |
| --- | --- |
| (a) | I/O（ファイル・標準入出力・プロセス）・外部コマンド・LLM |
| (b) | 外部の処理系（TypeScript の読み込み、zod、YAML・SQL・XML の parser、ハッシュ、ssot-contracts の engine など） |
| (c) | 再帰、または収束するまでの反復（Behavior は非再帰の DAG） |
| (d) | 型が実行時まで決まらない値（利用者の仕様・外部の文書）の走査 |
| (e) | 実行時の値に対する正規表現（組み立てた pattern、一致した部分の取り出し） |
| (f) | 計算量の悪化（Behavior には Map・Set と添字で更新する表が無い） |
| (g) | 順序・語彙の不足（複数の key の並べ替え、小文字・大文字への変換、`trim`・`split`・置換、文字列から数値への変換） |
| (h) | Leaf の呼び出し位置の制約 |
| (i) | 実行時と同じ判定を 1 か所に保つ |

現在、(h) に当たる処理はありません。

## 対象外: 製品の DSL

利用者の TypeScript のモデルと、そのモデルが呼ぶ公開の API は、この一覧の対象外です。speckeeper はこれらを利用者の関数としてそのまま実行します。

| ファイル | 内容 |
| --- | --- |
| `src/core/model.ts` の `Model`・`defineSpecs`・`mergeSpecs`・仕様の登録と取得の関数・`planBuildOutputs` と出力先の関数 | 利用者のモデル・lint・exporter・renderer の実行 |
| `src/core/model-registry.ts` | モデルの登録、利用者の lint・exporter・checker の実行 |
| `src/core/config-api.ts` | `defineConfig`・`defineModel` などの設定の API |
| `src/core/dsl/schema.ts`・`external-refs.ts`・`relation-schemas.ts`・`lint-rules.ts`・`exporters.ts`・`checkers.ts`、`src/core/relation.ts` | `speckeeper/dsl` と公開の型・schema・factory |
| `src/types/` | 公開の型と関数 |

## 残す処理

### CLI（`src/cli/`）

| ファイル | 関数 | 区分 | 内容 |
| --- | --- | --- | --- |
| `index.ts` | `registerProjectTypeScript`・`withProjectTypeScript`・handler の表 | (a)(b) | 利用者の TypeScript を読む loader の登録と、command の呼び出し |
| `usage-error.ts` | `endInvalidArguments`・`repeatedOptionHints` | (a) | 引数の誤りの出力と終了コード |
| `init.ts` | `runInit`・`copyTemplateDir`・`writeYamlInitFiles` | (a)(c) | 雛形のディレクトリを再帰して複写する |
| `build.ts` | `buildCommand` | (a) | 生成物の書き出し |
| `lint.ts` | `lintCommand`・`resolveGatePhase`・`runModelLint`・`outputLintResults`・`escapeWorkflowData` | (a)(b) | 利用者の lint と zod の実行、結果の出力 |
| `check.ts` | `checkCommand`・`loadExternalData`・`runLegacyChecks`・`runAllCoverageChecks`・出力の関数 | (a)(b) | ソースと外部の文書の読み込み、利用者の checker の実行、出力 |
| `check.ts` | `computeTransitiveCoverage` | (c) | 網羅の集合が変わらなくなるまで反復する |
| `drift.ts` | `driftCommand`・`normalizeContent`・`outputDriftResults` | (a) | 生成物とディスクのファイルの比較と出力 |
| `drift.ts` | `diffLines` | (f) | 最長共通部分列の表を添字で更新する |
| `impact.ts` | `impactCommand`・`analyzeImpact`・`outputImpactResults` | (a)(c) | 参照グラフの走査（`traverseReferenceGraph`）と出力 |
| `impact.ts` | `withSsotSpecs`・`locationsOf` | (a)(f) | ID を Map・Set で引き当てて仕様と注釈の位置を合わせる |
| `new.ts` | `newCommand`・`nextId`・`generateTemplate`・`camelCase` | (a)(g) | 次の ID の採番（文字列から数値）と要素のファイルの書き出し |
| `scaffold.ts` | `scaffoldCommand`・`printDiagnostics` | (a) | flowchart の読み込み、描画の呼び出し、書き出し |
| `convert.ts` | `runConvert` | (a)(b) | 利用者のモジュールの読み込みと YAML の書き出し |
| `review.ts` | `reviewCommand`・`reviewIngestCommand`・`reviewRebaselineCommand` と内部の関数 | (a) | LLM の判定、記録の読み書き、`git` の実行 |
| `insights.ts`・`audit-requirements.ts`・`propose-trace-links.ts`・`explain-impact-result.ts`・`propose-acceptance-criteria.ts` | 各 command の handler | (a) | 文脈の読み込み、LLM の呼び出し、出力 |
| `no-specs-notice.ts` | `noticeNoSpecs` | (a) | 標準エラーの通知 |

### 読み込みと検査（`src/core/`）

| ファイル | 関数 | 区分 | 内容 |
| --- | --- | --- | --- |
| `model.ts` | `loadYamlSpecs`・`loadYamlDir`・`validateSpec`・`validateSpecs`・`resolveModel` | (a)(b) | 仕様の YAML・JSON の読み込みと zod の検査 |
| `model.ts` | `buildReferenceGraph`・`compareStrings` | (i) | lint・build・impact・review が同じ参照グラフと並びを使う |
| `model.ts` | `traverseReferenceGraph` | (b)(c) | 深さの上限まで前線を広げる。辺の絞り込みは利用者の関数 |
| `design-lint.ts` | `parsePhase`・`runDesignLint`・`runSpecSetChecks` | (b)(i) | 検査は `contracts/` の Contract が持つ。ここは zod の phase の解析と、検査の入力の組み立てと結果の変換 |
| `design-lint.ts` | `concretizationSlots` | (g)(i) | TBD の判定は公開の関数 `isSlotUnresolved`（`trim`・大文字への変換）と同じものを使う |
| `spec-id.ts` | `specIdInTitleSource`・`specIdInFileNameSource` | (e) | ID から正規表現を組み立てる |
| `ssot-specs.ts` | `loadSsotSpecs`・`readResults` | (a)(b) | ssot-contracts での読み込みと試験の結果の読み込み |
| `ssot-specs.ts` | `idsOf`・`checkSsotSpecs` | (f) | 注釈と試験の結果を Map・Set で引き当てる |
| `global-scanner.ts` | `openapiScanner`・`ddlScanner`・`annotationScanner`・`runGlobalScan` と読み込みの関数 | (a)(b)(c)(d)(e) | ソースの glob と読み込み、OpenAPI の文書の再帰の走査、DDL の parser、注釈の正規表現 |
| `global-scanner.ts` | `runDeepValidation` と検査の関数 | (d) | OpenAPI・DDL の定義を走査し、利用者の constraint を実行する |
| `paths.ts` | `toPosixPath`・`toPosixPaths` | (g) | 区切り文字の置換 |
| `dsl/test-verification.ts` | `findTestFiles`・`specIdsNamedIn`・`parseTestResults`・`verifyTests` | (a)(e) | 試験のファイルと結果の読み込み、ID の正規表現 |
| `dsl/junit.ts` | `parseJUnit` | (b)(e) | XML の parser と試験名の照合 |
| `dsl/type-compat.ts` | `isTypeContainedBy` | (e)(g) | 型の表記の分解（大文字への変換と `trim`） |

### scaffold の入力（`src/scaffold/`）

| ファイル | 関数 | 区分 | 内容 |
| --- | --- | --- | --- |
| `mermaid-parser.ts` | `extractMermaidBlocks`・`parseFlowchart`・`parseMarkdownFlowchart` と行の解析の関数 | (e) | flowchart の各行を正規表現で取り出す |
| `edge-vocabulary.ts` | `normalizeLabel`・`resolveEdges`・`isTestLikeNode` など | (g) | ラベルと ID の小文字・大文字への変換、語彙との部分一致 |
| `template-registry.ts` | `inferLevelFromSubgraph`・`resolveModelTemplate`・`toPascalCase`・`toKebabCase` | (e)(g) | 名前の分割と大文字・小文字の変換 |
| `model-generator.ts` | `generateAllModelFiles`・`generateDesignIndex` | (f) | 同じクラスの node を Map・Set でまとめる |
| `model-generator.ts` | `generateModelFile`・`generateSpecDataFile`・`generateModelsIndex`・`collectCheckerBindings` | (g) | 描画の入力の組み立て（コメントを閉じる文字列の置換、大文字・小文字の変換）と `renderers/scaffold/` の描画の呼び出し |

### review（`src/review/`）

| ファイル | 関数 | 区分 | 内容 |
| --- | --- | --- | --- |
| `checks.ts` | `resolveReviewSetup`・`validateRules`・`selectTargets` | (a)(b)(e) | prompt の読み込み、zod の検査、利用者の `select` の実行、ID の正規表現 |
| `checks.ts` | `assessRecord`・`sameJudge` | (i) | 記録が古いかの判定は lint と review でこの 1 か所 |
| `checks.ts` | `planReview` | (a)(b) | packet の組み立てと記録の読み込み |
| `checks.ts` | `changedInputs`・`staleReasons`・`runOrder` | (d)(g) | key が実行時に決まる hash の比較と、複数の key の並べ替え |
| `context.ts` | `relationsContext`・`pathBack` | (b)(c) | 参照グラフの走査と経路の復元、YAML の書き出し |
| `gate.ts` | `runReviewGate` | (a) | 記録を読み、lint の診断にする |
| `judge.ts` | `judgeTargets` と内部の関数 | (a)(b) | LLM の呼び出しと回答の検査 |
| `output.ts` | `defineReviewOutput`・`buildOutputSchema`・`outputJsonSchema`・`buildJudgeSchema` | (b) | zod の schema の組み立て |
| `output.ts` | `checkSubject`・`normalizeWhitespace` | (d)(e) | 仕様の任意の欄の走査と空白の正規化 |
| `packet.ts` | `buildPacket`・`readPrompt`・`sha256`・`canonicalJson`・`sortKeys` | (a)(b)(c)(d) | ファイルの読み込み、ハッシュ、任意の値の再帰の整列 |
| `record.ts` | `readRecord`・`writeRecord`・`findingFingerprint` など記録の読み書き | (a)(b) | 記録のファイルと指紋のハッシュ |
| `record.ts` | `carryOverStatus`・`compareFindings`・`orderFinding`・`sortedRecord` | (d)(f)(g) | 指紋の件数の Map、複数の key の並べ替え、任意の欄の整列 |
| `registry.ts` | `buildReviewRegistry`・`withoutSourceFile` | (d) | 利用者の仕様の値の写し |

### その他

| ファイル | 関数 | 区分 | 内容 |
| --- | --- | --- | --- |
| `src/agents/context-builder.ts`・`orchestrator.ts` | 文脈の組み立てと task の実行 | (a) | LLM の呼び出し |
| `src/agents/formatter.ts` | `computeExitCode`・`formatResult` など | (a) | LLM の結果の出力と終了コード |
| `src/agents/formatter.ts` | `toSimpleYaml` | (c)(d) | 任意の値の再帰の書き出し |
| `src/external/insight-provider.ts` | `provide`・`collectEdgesAndAnchors`・`findRelationLocation` など | (a)(e) | 仕様とソースの読み込み、関係の行の位置の検索 |
| `src/external/insight-provider.ts` | `filterInsight` | (f) | ID の Set で辺と anchor を絞る |
| `src/ssot/` | `speckeeper ssot` の command と `speckeeper/ssot` の公開 | (a)(b) | ssot-contracts の engine の呼び出し |
| `src/utils/config-loader.ts` | `findConfigFile`・`loadConfig`・`mergeOverDefaults` | (a)(b) | 設定のファイルの探索と読み込み |
| `src/utils/file-writer.ts` | 書き出しと差分の検出の関数 | (a)(b) | ファイルの書き出しとハッシュ |
| `src/utils/glob.ts` | `globSync` と内部の関数 | (a)(c)(e) | ディレクトリの再帰の走査と pattern の照合 |
| `src/utils/version.ts` | `VERSION` | (a) | `package.json` の版の読み込み |
