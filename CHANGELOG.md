# 変更履歴

## Unreleased

- 要件と用語の Contract を `ssot/standard/` として package に含めました。
- `speckeeper.config` に `ssot` を書くと、`check` と `impact` が `ssot.config.yaml` の要件を注釈と試験の結果に照らします。
- `check --coverage` の推移的な網羅率の直接の件数は、モデルにある ID だけを数えます。前の版は、モデルに無い ID を数えて高く出ていました。上げた後に数字が下がる事があります。
- `speckeeper lint` の共通の検査（ID の重複、参照先、関係の段階、循環、孤立、phase）を `contracts/` の Contract として宣言し、package に含めました。診断の内容と終了コードは変わりません。
- 公開の API から `validateRelationLevel`・`detectCycles`・`RELATION_CONSTRAINTS`・型 `RelationValidationError`・`resolveReference`・`checkReferenceIntegrity` を削除しました。関係の段階・循環・参照先の検査には `speckeeper lint` を使ってください。

## 0.21.1

- `speckeeper ssot compile-behaviors` を削除しました。従来の `--root` で指定したフォルダに移動し、`npx ssot-contracts compile-behaviors` に残りの引数を渡してください。

## 0.21.0

- `speckeeper ssot compile-behaviors` で JavaScript、Go、Rust、Python、PHP 向けに検査コードを生成できるようになりました。
- `verifyTests` で Go、Rust、Python、PHP の注釈を照合し、JUnit XML から要件ごとの試験結果を取得できるようになりました。
