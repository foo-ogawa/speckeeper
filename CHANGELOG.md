# 変更履歴

## 0.21.1

- `speckeeper ssot compile-behaviors` を削除しました。従来の `--root` で指定したフォルダに移動し、`npx ssot-contracts compile-behaviors` に残りの引数を渡してください。

## 0.21.0

- `speckeeper ssot compile-behaviors` で JavaScript、Go、Rust、Python、PHP 向けに検査コードを生成できるようになりました。
- `verifyTests` で Go、Rust、Python、PHP の注釈を照合し、JUnit XML から要件ごとの試験結果を取得できるようになりました。
