### 9.1 Execution Time

**PERFORMANCE-001: Command Execution Time**

lint/build/drift within 1 minute for typical requirement scale (~500 items), check within 2 minutes (depends on file count)

- lint/build/drift within 60 seconds for 500 requirements scale
- check within 120 seconds for 1000 files scale
- build within 5 seconds for 1000 requirements, 100 entities, 50 screens

### 9.2 Portability

**PORTABILITY-002: Node.js Compatibility**

Works on Node.js (LTS)

- Verified on Node.js 22 LTS
- Verified on Node.js 24 LTS

**PORTABILITY-003: Multi-OS Support**

Avoid OS dependencies and work on Linux/macOS

- Verified on Linux (Ubuntu)
- Verified on macOS
- Eliminate OS-dependent code such as path separators

**PORTABILITY-004: path の pattern を、1 つの規則で file に展開する**

設定・spec・呼び出し元の path の pattern（`*`・`?`・`[…]`・`**`・`{a,b}`）を、1 つの規則で file と folder に展開し、`/` 区切りの path を並べて返す。中身を読む呼び出し（sources の paths、ssot の results、試験の file の検索）では、当たった folder を除く。file が 1 つも残らない pattern は、file の無い pattern として扱う。`.` で始まる名前は、pattern がその名前で `.` から始まる時だけ当たる。大文字と小文字は macOS と Windows で区別しない。拡張の glob（`@(…)` など）・`{1..3}`・`\` の escape は、文字のまま比べずに誤りにする。

- test/cli/check-sources.test.ts の「a pattern of sources that also names folders」で、file と folder の両方に当たる pattern が folder を除いて成功し、folder だけに当たる pattern が失敗になる。

### 9.3 Modifiability (Extensibility)

**EXTENSIBILITY-004: User-defined Models**

Users can define custom models by inheriting from Model base class

- Can define new models by inheriting from Model base class
- Can define model-specific schema, lint rules, and renderers
- Models registered in speckeeper.config.ts become targets of lint/build/check

**EXTENSIBILITY-005: Input Format Diversity**

Allow YAML/JSON input to lower participation barriers for non-developers

- Support TypeScript DSL input
- Support YAML format input
- Support JSON format input

**EXTENSIBILITY-006: Rule Extensibility**

Allow adding lint and check rules via plugin mechanism

- Custom lint rules can be added
- Custom check rules (external SSOT verification) can be added
- Rules are defined under Model._models/

### 9.4 Transparency

**TRANSPARENCY-007: Error Message Clarity**

Output errors showing requirement ID, file, and field name, providing messages that clearly show "why it failed"

- Errors include requirement ID/specification ID
- Errors include file path and line number (when possible)
- Errors include problematic field name
- Provide hints for fixes

### 9.5 Compatibility

**COMPATIBILITY-008: TypeScript Compatibility**

Type checking passes on TypeScript 5.0+

- Compiles successfully on TypeScript 5.0
- No type errors in strict mode

**COMPATIBILITY-009: ESM Support**

Provided in ES Modules format

- Can be imported via import statement
- Tree-shaking works

**COMPATIBILITY-010: 公開した名前を、消すと決めるまで残す**

package の入口（`speckeeper`・`speckeeper/dsl`・`speckeeper/insight-provider`・`speckeeper/ssot`）が公開した値と型の名前は、消すと決めるまで、同じ引数・返す値・型で公開する。製品の中で使わなくなった名前も残す。lint と同じ物を判定する関数は、判定を別に実装せず、lint の検査を呼ぶ。

- 公開版 0.21.1 の入口が公開した値と型の名前の全部を、同じ入口から公開する。
- 関係の段階・循環・登録簿の参照を判定する関数と、関係の種別の制約の表が、公開版 0.21.1 と同じ値を返す。

### 9.6 Deployability

**DEPLOYABILITY-010: npm Distribution**

Can be distributed as npm package

- Can publish package via npm publish
- Can install via npm install speckeeper

**DEPLOYABILITY-011: bin の bundle は、任意の依存の無い folder でも動く**

配布する `speckeeper` の bin（dist/speckeeper.bundle.mjs）は、任意の依存（@aaac/runtime）を導入していない folder でも起動し、LLM を呼ばない機能（--version・--show-prompt）が動く。

- test/bundle/isolation.test.ts の「starts without @aaac/runtime installed」と「constructs LLM prompt from isolated directory (--show-prompt)」の試験が成功する。

**DEPLOYABILITY-012: 版の番号は、package.json の version だけから取る**

--version・init が書く package.json の依存の版・insights の sourceVersion は、package.json の version を build の時に埋め込んだ値を使い、置いた場所に依らず同じ版を示す。

**DEPLOYABILITY-013: 依存の脆弱性の更新が、新しい脆弱性を入れない事を確かめる**

依存の更新の workflow は、repository の全部の lockfile の脆弱性を、更新の前と後で advisory の ID と lockfile の組で比べ、更新で増えた物が在れば失敗にし、残る物を一覧にする。

