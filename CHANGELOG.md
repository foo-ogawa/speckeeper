# 変更履歴

## 0.22.0

- 要件と用語の Contract を `ssot/standard/` として package に含めました。
- `ssot/standard/` の要素は、値の無い関係の欄（`<種別>Targets` と `relationNotes`）を省略できます。省略は空の配列と同じ意味で、空の配列を書く形もそのまま使えます。
- `speckeeper.config` に `ssot` を書くと、`check` と `impact` が `ssot.config.yaml` の要件を注釈と試験の結果に照らします。
- `check --coverage` の推移的な網羅率の直接の件数は、モデルにある ID だけを数えます。前の版は、モデルに無い ID を数えて高く出ていました。上げた後に数字が下がる事があります。
- CLI の引数の解析と検査を、`cli-contracts` が生成する program に置き換えました。引数の誤りの終了コードは変わりません。次の点が変わります。
  - 繰り返して指定する option は、値ごとに option を指定します。`--check a b` は `--check a --check b` に書き換えてください。1 回の指定に複数の値を続けると、引数の誤りになり、option を繰り返す書き方を表示します。対象は `--check`・`--target`（`review`、`review rebaseline`）と `--contract`・`--renderer`・`--relation`（`ssot`）です。
  - command・option の打ち間違いに、候補（`Did you mean ...?`）を表示しません。
  - 引数の誤りの文は、指定した値と、不明な command・option の名前を表示しません。
  - `--config`（`insights` を除く）と `scaffold --source` に存在しないパスを指定すると、command を実行せず引数の誤りにします。
  - 必須の option の指定漏れ、`ssot resolve` の `--contract` と `--instance` の指定の誤り、`extract` の command ID の指定漏れの文が変わります。
  - `review ingest --help` と `review rebaseline --help` は、その command の option だけを表示します。
- `speckeeper agents` の出力の宣言が、package の内部の構成に合わせて変わります。削除したファイルの宣言が無くなり、`speckeeper lint` の検査の Contract と `speckeeper scaffold` の Renderer Contract、それぞれの生成物などの宣言が増えます。
- `speckeeper lint` の共通の検査（ID の重複、参照先、関係の段階、循環、孤立、phase）を `contracts/` の Contract として宣言し、package に含めました。診断の内容と終了コードは変わりません。
- 公開の API から `validateRelationLevel`・`detectCycles`・`RELATION_CONSTRAINTS`・型 `RelationValidationError`・`resolveReference`・`checkReferenceIntegrity` を削除しました。関係の段階・循環・参照先の検査には `speckeeper lint` を使ってください。
- `speckeeper scaffold` の入力の flowchart のラベルに単独の CR がある場合、生成するファイルでは LF になります。
- 依存から `handlebars` を外しました。project のコードで `handlebars` を使っている場合は、project の依存に追加してください。

## 0.21.1

- `speckeeper ssot compile-behaviors` を削除しました。従来の `--root` で指定したフォルダに移動し、`npx ssot-contracts compile-behaviors` に残りの引数を渡してください。

## 0.21.0

- `speckeeper ssot compile-behaviors` で JavaScript、Go、Rust、Python、PHP 向けに検査コードを生成できるようになりました。
- `verifyTests` で Go、Rust、Python、PHP の注釈を照合し、JUnit XML から要件ごとの試験結果を取得できるようになりました。
