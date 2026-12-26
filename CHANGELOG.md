# 変更履歴

## Unreleased

### 今までの使い方に掛かる変化

設定に `ssot` を書いた project:

- `ssot` の検査の失敗の行で、項目の ID の後に、失敗の種類を表す code が入ります（`✗ [FR-001] REQUIREMENT-001 …`）。文・重大度・終了コードは変わりません。行の全体を文字列で照らしている場合は、code の分を直してください。
- `ssot.docs` に書いた文書で、`ssot_text` の印の中の文が SSOT の今の文と違うと、`check` が失敗になります（`DOCUMENT-005`）。0.22.0 では成功していた project も、文書が古いと失敗します。`npx embedoc build` で直ります。
- `ssot.docs` に書いた文書で、`ssot_text` の印が、存在しない項目か欄を指すと、`check` が失敗になります（`DOCUMENT-006`）。
- `ssot.requireUsecase: true` は、ユースケースを指さない要件でも、`derived: true` と理由（`derivedRationale`）が在れば失敗にしません。理由の無い `derived` の要件は、今までどおり失敗になります。
- `check` の要約に行が増えます。根拠（`basis`）の欄が無い要件と `none` だけの要件の件数、関係を決めていない要件の組の件数、`requireUsecase` では `derived` の要件の一覧です。

すべての project:

- `review.dir` に絶対 path を書くと、そのフォルダに記録を書きます。前の版は、project の下の path として扱っていました。
- `lint` と `impact` の `--format json` では、project の設定やモデルのコードが標準出力に書く文を、標準エラーに出します。標準出力は JSON だけになります。

### 新しい機能

- `check --format json` で、`check` の結果を 1 つの JSON で出します。失敗の code と場所、要件ごとの判定（`met`・`partial`・`none`）、件数と割合を含みます。
- `impact` に、コードの場所（`src/order/total.ts:12`）か試験の名前を渡すと、そのコードか試験が結ばれた要件を出します。`ssot.fragments` などを書いた project で使えます。
- `ssot.results` の行に `testedCommit` を書くと、今の commit の結果だけを数えます。別の commit の結果と、commit していない変更が在る時の結果は、理由を挙げて失敗にします。
- `ssot.results` の行に `testedArtifact` を書くと、今在る成果物（実機やイメージに入れる file）を試した結果だけを数えます。
- `ssot.coverage` に `evidence: error` を書くと、試験以外で確かめる受け入れ条件に記録が無い時、失敗になります。書かない時は、今までどおり数えるだけです。
- 受け入れ条件に `verificationMethods` を書くと、確かめ方を複数にできます。`all` は全部を、`any` はどれか 1 つを求めます。
- 要件に `acceptsInput: true` を書くと、正常でない入力の受け入れ条件（`kind: robust`）を 1 件以上求めます。
- 要件・設計・細かい決めに `excludesTargets` を書くと、同時に成り立たない 2 件が両方とも有効な時、失敗になります。
- 要件の `relationFindings` に、ほかの要件と読み比べた結果を書けます。解消（`resolution`）を書いていない矛盾は失敗になります。
- 要約に、同じコード・同じ値の対象・同じ用語を持つのに、関係を決めていない要件の組の件数を出します。関係を書くか、関係が無いと書くと消えます。失敗にはしません。`check --verbose` で、コードと値の組の一覧が出ます。
- `ssot.values: true` の project で、`values` の行に `inCode: true` を書くと、項目を実装するコードに同じ値の定数が在るかを照らします。無い時は失敗になります。
- `ssot.files` の行に Contract か schema の file の path をそのまま書くと、`items` の設計の実装に数えます。
- `ssot.verification` に段の名前を書くと、`check` が、要件ごとの検証の記録と、今の要件・設計・コード・試験を比べます。記録の無い要件と、記録の後に変わった要件は、どの段でも失敗になります。
  - `recorded` は、署名を求めません。署名の無い記録の件数を、要約の最初の行に出します。
  - `signed` は作った人の署名を、`audited` は別の鍵の監査の署名も求めます（`VERIFY-004`・`VERIFY-006`）。
  - **署名を照らす機能は、まだ在りません。** どの記録も未署名と数えるので、`signed` と `audited` は、今は必ず失敗になります。今使えるのは `recorded` だけです。
  - 記録は、`review --emit <dir>` が書く file を読んで答えを書き、`review ingest <dir>` で作ります。
  - 要件の変更・受け入れ条件の削除・要件の削除は、理由と、コードと試験のほかの根拠を答えに書くまで失敗になります（`CHANGE-001`・`CHANGE-002`）。
  - この設定を書いた project では、`review` の検査の ID に `verification` を使えません。
- 役割と、1 人が兼ねてはいけない役割の組を書く標準の型 `speckeeper.role` を加えました。
  - `check` は、署名する役割（`signsAs`）の署名が欠けた検証の記録（`SIGNER-002`）と、記録を読む設定が無い場合（`SIGNER-003`）を失敗にします。
  - `ssot.verification` が `recorded` の project では、役割を署名と照らしません。
  - 署名を照らす機能が入るまで、記録に書かれた署名は数えません。1 つの鍵が兼ねてはいけない 2 つの役割で署名した記録（`SIGNER-001`）は、その機能が入った後に失敗になります。
  - 役割を書いていない project の動きは変わりません。

### 修正

- `speckeeper scaffold` が、入力の仕様書（`docs/scaffold-mermaid-spec.md`）のとおりに動くようになりました。既に作った file には触れません。`--force` で作り直すと、次の点が替わります。
  - subgraph の題の語から水準を決め、題に当たる語が無い時は ID の語から決めます。前の版で L0 になっていた `L1[Layer one]` や `S [Requirements]` は、L1 になります。
  - 2 語以上の class のモデルの名前が PascalCase になります（`systemRequirement` は `Systemrequirement` から `SystemRequirement`）。型・class・変数の名前も同じです。file の名前は変わりません。
  - 種別の class の無い node のモデルの名前も、同じ規則になります（`MyNode` は `Mynode` から `MyNode`）。
  - 二重引用符で囲んだ題を、引用符を除いて読みます。`]` を含む題も書けます。
  - 引用符の無い題の中に `]` が在ると、警告を出します。
- `sources` の `paths` が folder にも当たる時（`test/*` など）に、`check` が失敗しなくなりました。folder を除いて読みます。
- `review --emit` が、書き出す対象が無く、出力先の folder も無い時に、失敗しなくなりました。

## 0.22.0

### 今までの使い方に掛かる変化

- 設定に `ssot` を書かない project で今までの動きが変わるのは、この節と「修正」の項目だけです。`sources` の注釈の書き方は変わらず、JSDoc の中の注釈も今までどおり読みます。
- CLI の引数の解析と検査を、`cli-contracts` が生成する program に置き換えました。引数の誤りの終了コードは変わりません。次の点が変わります。
  - command・option の打ち間違いに、候補（`Did you mean ...?`）を表示しません。候補の表示は、後の版で戻します。
  - 引数の誤りの文は、指定した値と、不明な command・option の名前を表示しません。
  - 必須の option の指定漏れと、`ssot resolve` の `--contract` と `--instance` の指定の誤りの文が変わります。
  - `review ingest --help` と `review rebaseline --help` は、その command の option だけを表示します。
  - help は、端末の幅によらず 80 桁で折り返します。
- `speckeeper extract` が出力する宣言で、`--config` と `scaffold --source` の `file.exists` が無くなり、繰り返しの option の `value_name` が `id...` などの形になります。command の動きは変わりません。
- `check --coverage` の推移的な網羅率は、モデルにある ID だけを数えます。前の版は、独自の `scanner` がモデルに無い ID を返すと、その ID も数えて高く出ていました。独自の `scanner` を使う project では、上げた後に数字が下がる事があります。
- `lint` は、YAML・JSON に書いた spec の指摘に、その file と行（`File: design/requirements.yaml:12`）を出します。`--format json` では `locations` に出ます。`--format github` の出力は変わりません。
- `check` の失敗には、文に無い欄の名前（`Field:`）と、YAML・JSON に書いた spec では file と行（`File:`）を出します。`lint` と `check` の今までの行・欄と終了コードは変わりません。
- `RELATION_CONSTRAINTS` は読むための表になりました。書き替えても、`validateRelationLevel` の判定は変わりません。関係の種別ごとの制約は、`speckeeper lint` と同じ Contract（`contracts/`）が決めます。
- `detectCycles` は、1 つの項目から非常に多くの関係が出る入力で遅くなります（1 つの項目から 20,000 件の関係で、十数倍から数十倍の時間）。結果は変わりません。
- 依存から `handlebars` を外しました。project のコードで `handlebars` を使っている場合は、project の依存に追加してください。
- `speckeeper scaffold` の入力の flowchart のラベルに単独の CR がある場合、生成するファイルでは LF になります。
- `speckeeper agents` の出力の宣言が、package の内部の構成に合わせて変わります。削除したファイルの宣言が無くなり、`speckeeper lint` の検査の Contract と `speckeeper scaffold` の Renderer Contract、それぞれの生成物などの宣言が増えます。
- package に含める `docs/design/` の `functional-requirements.md`・`nonfunctional-requirements.md`・`constraints.md` を、`design-items.md` に置き換えました。
- `speckeeper lint` の共通の検査（ID の重複、参照先、関係の段階、循環、孤立、phase）を `contracts/` の Contract として宣言し、package に含めました。診断の内容と終了コードは変わりません。

### 新しい機能

- 設定に `ssot` を書くと、`check` が `ssot.config.yaml` の要件を注釈と試験の結果に照らします。存在しない ID の注釈、2 件の項目が持つ同じ ID、失敗か skip の結果が 1 件でも在る試験、実装か試験の無い要件は失敗になります。注釈と結果の題名は、要件の ID のほか、要件を満たす設計・細かい決めの ID でも要件に結ばれます。受け入れ条件の全部を試験以外で確かめる要件には、試験を求めません。要約に、全部の要件のうちコードの在る要件と試験の在る要件の件数と割合を出します。
- `ssot.results` に試験の結果の file（JUnit XML、Vitest・Jest の JSON、`go test -json` の出力）を書くと、`check` は要件ごとの試験の結果を照らし、結果の無い要件を失敗にします。`fragments` も書いた時は、結果の題名に在る ID ではなく、`@verifies` を書いた試験に結び付いた結果で決めます。どの試験にも結ばれない失敗の結果が 1 件でも在れば、`fragments` の対象の外の試験の失敗や、Go の `TestMain` のような試験の外の失敗でも、`check` は失敗になります。題名が文字列でない試験（`it(title, …)`）と、一番外のループや `if` の中の試験には結果を結べないため、`@verifies` を書いたこの形の試験が在る file では、どの試験にも結ばれない skip の結果も失敗になります。
- `ssot` を書くと、`impact` が `ssot.config.yaml` の項目の関係もたどり、注釈の位置を出力します（`--format json` では `locations`）。`ssot.fragments` が在れば、項目に結ばれたコードの断片・`files` と `generated` の file・試験の位置を出力します。
- `ssot.fragments` を書くと、`check` がソースを宣言・メソッド・試験の単位（断片）で読み、`@implements` の無い実装、`@verifies` の無い試験、どの役にも入らない file を失敗にします。対象は TypeScript・JavaScript・Go・Rust・shell・Python・PHP・Swift・C です。ほかのソースコード（`.rb`・`.java`・`.ps1`・`.vue`・`.sql`・`.prisma`・`.tf`・`.hbs`・`.tpl`・`.css`・`.html`・`Makefile` などと、拡張子の無い、`#!` の行の処理系が ruby・perl などの file や実行の許可の付いた file）も、どの役にも入らない時は失敗になります。中は読まないので、`files` などの glob に入れて要件に結んでください。
- `ssot.fragments` を書いた project では、どの役にも入らず、ソースコードとも分からない file（`.json`・`.toml`・`LICENSE` など）の件数を、種類ごとに `check` の要約の 1 行（`Not checked (no known source type)`）に出します。失敗にはしません。`check --verbose` では file の一覧も出します。検査に入れる時は、`files` などの行に書いてください。
- `ssot.testSupport` の行に、断片として読まない言語の file（`.sql` など）も書けます。file 1 つを、行の `items` に結ぶ補助として数えます。
- `typescript` を、省略できる peer の依存に加えました（範囲は `*` で、どの版を入れた project でも install できます）。TypeScript・JavaScript の断片を読む時に使い、5 系か 6 系が必要です。7 系では、5 系か 6 系を入れるように伝える誤りになります。入れた版が読めない構文の在る file は、版と file と行を示して失敗になり、その file の断片は数えません。JavaScript の file の `0755`・`'\033[31m'`・引数の decorator など、TypeScript が拒む書き方でも断片を正しく読める物は、失敗にしません。`ssot.fragments` でこの 2 つを読まない project には要りません。
- 断片の注釈は、直前の行のコメントに `@implements <ID>`・`@verifies <ID>` と書きます。複数の ID は空白かカンマで区切ります。ID でない語、JSDoc などの文書のコメントと `/* */` の中の注釈は失敗になります。
- 試験の file と、確かめるコードの言語が違う場合は、`@verifies(go) <ID>` のように言語を書きます。書いた言語は、成功を数える言語です。結果を言語ごとに分けた試験では、項目の掛かるほかの言語の失敗か skip も失敗になります。
- 共有の試験を持つ関数の呼び出し（`suite(make)`）は、直前の行に `@verifies` を書くと試験に数えます（TypeScript・JavaScript）。
- 試験の関数や `describe`・`it` の無い試験の台本は、頭のコメントに `@verifies` を書くと、file の全体を 1 つの試験に数えます。
- `ssot` の `files`・`generated`・`vendored`・`testSupport`・`testData` に `{ files, items }` の行を書くと、注釈を書けない file や生成した file を、`items` の ID に結べます。
- YAML・Dockerfile などは頭のコメントの `# @implements <ID>` で、文書は 1 行の `<!-- @implements <ID> -->` で、実現する ID に結べます。
- `check` は、実装の断片、`files` の file、試験、`testSupport` の補助、`generated` の file、`vendored` と `testData` の行が、要件に届くか（直接、または設計・細かい決めを経て）を照らし、届かない物を失敗にします。
- 要件に届かない物を失敗にせず数えるだけにするには、`ssot.requireRequirementTrace` に `{ enforce: false, reason: '<理由>' }` と書きます。要約の先頭に、その理由と、届かない件数を役ごとに出します。
- `ssot.coverage` を書くと、設計・細かい決め・要件ごとに、適用する言語の全部に実装と試験が在るかを照らします。`mode` は、注釈で数える `markers` と、成功した試験の結果で数える `results` です。
- `mode: results` は、`describe.each`・`it.each` などの試験も、値を埋めた題名の結果をまとめて元の試験に結び付けます（TypeScript・JavaScript）。
- `ssot.coverage` は、`verificationMethod: test` の受け入れ条件ごとに、項目の言語の全部に試験が在るかも照らします。`criteria: count` にすると、数えるだけで失敗にしません。
- 受け入れ条件の `verificationMethod` が `review`・`demo`・`inspection`・`analysis` だけの項目には、試験を求めません。確かめた記録は、受け入れ条件の `evidence` に、git で管理している file のパスか、ほかの項目の ID で書きます。記録の無い条件は数えるだけで失敗にせず、見つからない file と ID は失敗にします。
- `ssot.coverage` の要約は、項目と受け入れ条件を確かめ方で分けて出します。試験で確かめた物、記録の在る物、試験の無い物、記録の無い物に分け、`mode: results` では、失敗か skip の結果が在る物と、試験は在るが結果の無い物も分けて、ID を出します。
- `ssot.values` を `true` にすると、設計と細かい決めの `values` の食い違いと、断片の文に無い誤りの名前を失敗にします。
- `ssot.docs` に Markdown の glob を書くと、embedoc の印の外に在る文を失敗にします。見出しと、`<!-- @implements <ID> -->` の行は除きます。
- `ssot.requireUsecase` を `true` にすると、ユースケースを指さない要件を失敗にします。
- `ssot` の中の知らない欄と、形の違う値は、欄の名前を示して失敗になります。`ssot` の外の知らない欄は、今までどおり無視します。
- 標準の Contract を `ssot/standard/` として package に含めました。種類は、要件（機能・非機能・制約）・ユースケース・用語・設計・細かい決め・説明・外部の物です。`ssot.config.yaml` の `contracts` に `node_modules/speckeeper/ssot/standard` を書いて使います。
- 標準の要件は、決めた人の記録（`basis` の `kind: decision`）と確認の状態（`confirmation`）が必須です。宣言の無い欄は誤りになり、値の無い関係の欄（`<種別>Targets` と `relationNotes`）は省略できます。
- `review` の context に `ssot-trace` を加えました。対象の項目と、それを指す実装と試験の断片の本文を packet に入れます。`ssotTraceContext` として公開の API からも使えます。
- `ssot-trace` の記録が古くなると、`lint` は、変わった物が項目か断片か試験かを、名前と、結ばれた要件とともに示します。断片の行がずれただけでは古くなりません。
- `speckeeper/embedoc` に、embedoc の部品を 2 つ加えました。`ssotText`（`ssot_text`）は SSOT の項目の文を、`testExample`（`test_example`）は試験の file の `#region` の行を、文書に差し込みます。
- `verifyTests`・`parseTestResults` で、`go test -json` の出力を読めます。
- 公開の型に `SsotSettings`・`MetaModelLintRule`・`MetaModelCheckResult` を加えました。

### 修正

- `verifyTests`・`parseTestResults` は、JUnit XML の試験の題名に書いた ID（`FR-001 stores the order`、`adds the order [FR-001]`）も読みます。前の版は、関数名の形（`test_fr_001`）の ID だけを読み、題名の ID を `notFound` にしていました。
  - 引数・副試験名・データセット名の中の ID は、前の版と同じく数えません（`test_login[FR-001]`、`TestLogin/FR-001`、`testLogin with data set "FR-001"`）。
  - 題名に ID を書いた試験が失敗か skip だと、前の版で合格だった ID が `failed` に替わる事があります。
- `docs/scaffold-mermaid-spec.md` の、存在しない checker の関数を使う説明を、設定の `sources` に書く説明に直しました。`scaffold` の option（`-F`・`--format`）、関係の種別ごとの水準の制約、その制約に合わない例も直しました。
- `docs/` の古い説明を、今の動きに合わせました。`model-guide.md` の例を、非推奨の `externalChecker` から `deepValidation` に替え、`framework_requirements_spec.md` の全体の流れの図とリンク、`model_entity_catalog.md` のモデルの置き場を直しました。

## 0.21.1

- `speckeeper ssot compile-behaviors` を削除しました。従来の `--root` で指定したフォルダに移動し、`npx ssot-contracts compile-behaviors` に残りの引数を渡してください。

## 0.21.0

- `speckeeper ssot compile-behaviors` で JavaScript、Go、Rust、Python、PHP 向けに検査コードを生成できるようになりました。
- `verifyTests` で Go、Rust、Python、PHP の注釈を照合し、JUnit XML から要件ごとの試験結果を取得できるようになりました。
