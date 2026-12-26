# Design Items

## Functional

| ID | Title | Area |
|----|-------|------|
| COMMON-100 | Common Requirements (All Models) | COMMON |
| COMMON-101 | ID Management | COMMON |
| COMMON-102 | Phase Management | COMMON |
| COMMON-104 | Model Definition | COMMON |
| COMMON-105 | Project Initialization | COMMON |
| COMMON-106 | Artifact Class-Based Scaffold | COMMON |
| COMMON-107 | Core-Provided Model Factories | COMMON |
| MODEL-200 | External SSOT Reference | MODEL |
| MODEL-201 | External SSOT Path Configuration | MODEL |
| BUILD-300 | Generation (build) | BUILD |
| BUILD-301 | Rendering Feature for External Programs | BUILD |
| BUILD-302 | Machine-readable Artifacts (specs/) | BUILD |
| LINT-400 | Lint/Validation | LINT |
| LINT-401 | Common Lint Items | LINT |
| LINT-402 | Custom Lint Rules | LINT |
| DRIFT-500 | Drift Check | DRIFT |
| CHECK-600 | External SSOT Consistency Check | CHECK |
| CHECK-601 | Three Categories of Consistency Check | CHECK |
| CHECK-602 | Check Command | CHECK |
| CHECK-603 | External Checker | CHECK |
| CHECK-604 | Coverage Verification | CHECK |
| CHECK-605 | Model-Integrated Check Architecture | CHECK |
| IMPACT-700 | Change Impact Analysis | IMPACT |
| IMPACT-701 | Inter-model Relations | IMPACT |
| IMPACT-702 | Verified-By / Verifies Relation Types | IMPACT |
| IMPACT-703 | Edge Type-Specific Relation Schema | IMPACT |
| EXPORT-800 | Artifact Export (optional) | EXPORT |
| CHECK-1000 | External Checker Implementation | CHECK |
| CHECK-1001 | OpenAPI YAML/JSON Parsing | CHECK |
| CHECK-1002 | OpenAPI Spec ID Verification | CHECK |
| CHECK-1003 | OpenAPI Missing Spec ID Warning | CHECK |
| CHECK-1004 | OpenAPI Method Check | CHECK |
| CHECK-1005 | OpenAPI Parameter/Response Check | CHECK |
| CHECK-1006 | OpenAPI Mismatch Warnings | CHECK |
| CHECK-1007 | OpenAPI File Not Found Error | CHECK |
| CHECK-1008 | OpenAPI Parse Failure Error | CHECK |
| CHECK-1009 | SQL DDL Parsing | CHECK |
| CHECK-1010 | SQL Table Existence Check | CHECK |
| CHECK-1011 | SQL Column Existence Check | CHECK |
| CHECK-1012 | SQL Type Consistency Check | CHECK |
| CHECK-1013 | SQL Checker Warnings | CHECK |
| CHECK-1014 | SQL File Not Found Error | CHECK |
| CHECK-1015 | SQL Parse Failure Graceful Degradation | CHECK |
| CHECK-1016 | Checker Pattern Consistency | CHECK |
| CHECK-1017 | Source Path Fallback | CHECK |
| CHECK-1018 | Minimal New Dependencies | CHECK |
| CHECK-1019 | Checker Documentation Accuracy | CHECK |
| LLM-1100 | LLM-Powered Requirement Audit | LLM |
| LLM-1101 | LLM-Powered Trace Link Proposal | LLM |
| LLM-1102 | LLM-Powered Impact Explanation | LLM |
| LLM-1103 | LLM-Powered Acceptance Criteria Proposal | LLM |
| CONVERSION-1104 | TypeScript to YAML Conversion | CONVERSION |
| REVIEW-1200 | Review Check Declaration | REVIEW |
| REVIEW-1201 | Review Context Provider | REVIEW |
| REVIEW-1202 | Review Packet Hash | REVIEW |
| REVIEW-1203 | Review Judge Execution | REVIEW |
| REVIEW-1204 | Review Credential Policy | REVIEW |
| REVIEW-1205 | Review Output Schema | REVIEW |
| REVIEW-1206 | Incremental Review Selection | REVIEW |
| REVIEW-1207 | Review Verifier | REVIEW |
| REVIEW-1208 | Judgment Record Store | REVIEW |
| REVIEW-1209 | Review Gate in Lint | REVIEW |
| REVIEW-1210 | Manual Review Emit and Ingest | REVIEW |
| LLM-1211 | Single LLM Runtime | LLM |
| REVIEW-1212 | Review Rebaseline | REVIEW |
| REVIEW-1213 | Review Rules | REVIEW |
| SSOT-1300 | SSOT Contracts Engine | SSOT |
| TYPE-1 | 要求の型は決めた人の記録の根拠と確認の状態を必須にする | TYPE |
| TYPE-2 | 設計は要求と別の型で、出どころと、出どころに応じた結び先を必須にする | TYPE |
| TYPE-3 | 設計と細かい決めの関係は、参照先の型を固定する | TYPE |
| TYPE-4 | 設計・細かい決めの依存の輪を失敗にする | TYPE |
| TYPE-5 | 要素どうしの関係は、種別が許すレベルと向きに従う | TYPE |
| TYPE-6 | 要求どうしの関係を、種別ごとの欄で持って読む | TYPE |
| TYPE-7 | 関係の 2 つの形の食い違いを失敗にする | TYPE |
| TYPE-8 | 説明は、説明してよい種類の項目だけを説明の対象にとる | TYPE |
| TYPE-9 | 設計と細かい決めは、約束を実現する言語を必須にする | TYPE |
| TRACE-1 | check は speckeeper の設定の ssot から SSOT の Instance を ID 付きで読む | TRACE |
| TRACE-2 | 2 件の項目が持つ ID を失敗にする | TRACE |
| TRACE-3 | 断片の直前の行のコメントの @implements と @verifies を ID の一覧として読む | TRACE |
| TRACE-4 | 読まれない形のコメントに書いた注釈を失敗にする | TRACE |
| TRACE-5 | SSOT に無い ID を指す注釈を失敗にする | TRACE |
| TRACE-6 | 試験の @verifies が、試験してよい種類でない項目を指すと失敗にする | TRACE |
| TRACE-7 | 注釈の一覧の、ID として読めない語を失敗にする | TRACE |
| TRACE-8 | 実装の断片のうち @implements の無い物を失敗にする | TRACE |
| TRACE-9 | 試験の断片のうち @verifies の無い物を失敗にする | TRACE |
| TRACE-10 | 要求に届かない実装の断片・試験・生成物を失敗にし、理由を書いて緩めた時だけ数える | TRACE |
| TRACE-11 | どの役の glob にも入らない、git で管理している file を失敗にする | TRACE |
| TRACE-12 | 宣言の単位の無い file は、頭のコメントの @implements で結ぶ | TRACE |
| TRACE-13 | 生成物として断片の検査から外す file は、生成物である事を確かめる | TRACE |
| TRACE-14 | 役の行の items が指す ID は SSOT の Instance に在る | TRACE |
| TRACE-15 | 実装の断片を、届く先ごとに、断片 1 つずつ file と行で一覧にする | TRACE |
| TRACE-16 | 要求を、確認・根拠・設計の有無の状態ごとに数える | TRACE |
| TRACE-17 | SSOT の照合の結果は、終了コードで成否を返す | TRACE |
| FRAG-1 | file の言語を、拡張子と `#!` の行で決める | FRAG |
| FRAG-2 | ソースを宣言・メソッド・文・試験の断片に分け、直前のコメントを断片に付ける | FRAG |
| FRAG-3 | TypeScript と JavaScript の断片を、TypeScript の compiler API で読む | FRAG |
| FRAG-4 | Go の断片を読む | FRAG |
| FRAG-5 | Rust の断片を読む | FRAG |
| FRAG-6 | シェルの断片を読む | FRAG |
| FRAG-7 | Python の断片を読む | FRAG |
| FRAG-8 | PHP の断片を読む | FRAG |
| FRAG-9 | Swift の断片を読む | FRAG |
| FRAG-10 | C の断片を読む | FRAG |
| FINGERPRINT-1 | 断片のフィンガープリントは、コメントと空白を除いた字句の列の hash とする | FINGERPRINT |
| FINGERPRINT-2 | 断片の中の別の断片は、外側の断片のフィンガープリントに入れない | FINGERPRINT |
| FINGERPRINT-3 | 正規の JSON と hash の計算は 1 か所に置き、review の記録とフィンガープリントが共に使う | FINGERPRINT |
| FINGERPRINT-4 | 断片に分けて読まない file のフィンガープリントは、file の全文の hash とする | FINGERPRINT |
| FINGERPRINT-5 | 要求・設計・細かい決めは、約束の欄の単位ごとにフィンガープリントを持つ | FINGERPRINT |
| FINGERPRINT-6 | 断片が使う import を、名前で断片に結ぶ | FINGERPRINT |
| VERIFY-1 | 検証の記録は、要求ごとに 1 つの file に、約束・コード・試験・import の値を持つ | VERIFY |
| VERIFY-2 | 検証の状態は、記録と今の中身と、照らした署名から 1 か所で決める | VERIFY |
| VERIFY-3 | 手で直した記録は失敗にする | VERIFY |
| VERIFY-4 | check は、ssot.verification を書いた時だけ、全部の要求の記録を照らす | VERIFY |
| VERIFY-5 | 記録の置き場は、project の外の絶対の path でもよい | VERIFY |
| VERIFY-6 | 署名の欄の形と、署名の対象の文字列を決める | VERIFY |
| VERIFY-7 | 要求の変更と削除は、理由と、コードの外の根拠を記録に書くまで失敗にする | VERIFY |
| VERIFY-8 | 検証の記録は、review の --emit で出した物への答えから作る | VERIFY |
| VERIFY-9 | 記録に求める署名は、使う側が選んだ段で決める | VERIFY |
| COVER-1 | 設計と細かい決めは、掛かる言語ごとに実装の断片と試験を持つ | COVER |
| COVER-2 | 要求は、それを満たす設計を通して、言語ごとに実装と試験を持つ | COVER |
| COVER-3 | 試験で確かめる受け入れ条件は、試験を持つ | COVER |
| COVER-4 | results の形では、結果が全部成功した試験だけを数える | COVER |
| COVER-5 | 試験の結果を、試験の断片に結ぶ | COVER |
| COVER-6 | 他の言語のコードを生成する glob の断片と生成物を、生成先の言語に数える | COVER |
| COVER-7 | 試験の @verifies の括弧の言語で、試験を数える言語を指定する | COVER |
| COVER-8 | カバレッジの数を、言語ごとに、満たした数と全体の数と未達の ID で出す | COVER |
| COVER-11 | 受け入れ条件の全部を試験以外で確かめる項目には、試験を求めない | COVER |
| COVER-12 | 試験以外で確かめた記録を照らし、確かめ方ごとの数を足し合わせずに出す | COVER |
| COVER-13 | コードの在る要求と試験の在る要求の、件数と割合を出す | COVER |
| COVER-14 | 別の commit の試験の結果と、何の結果かが分からない結果を、結果が無いのと同じに扱う | COVER |
| COVER-15 | 試験以外で確かめる受け入れ条件の記録を、設定で必須にし、確かめ方を複数書ける | COVER |
| COVER-9 | 要求の実装と試験を、要求を満たす設計を通して数える | COVER |
| VALUE-1 | 同じ対象の同じ性質に、重なる範囲で違う値を書いた 2 件を失敗にする | VALUE |
| VALUE-2 | 設計に書いたエラーの名前を、その設計を実装する断片に求める | VALUE |
| DOCS-1 | embedoc の部品 ssot_text で、SSOT の項目の文を md に差し込む | DOCS |
| DOCS-2 | ssot_text の印が SSOT と合わない場合は embedoc の build を失敗にする | DOCS |
| DOCS-3 | embedoc の差し込みの印の外の文を失敗にする | DOCS |
| DOCS-4 | 機械が読む md と生成物の md を、印の外の文の検査から外す | DOCS |
| DOCS-5 | 差し込みの印は、embedoc と同じ規則で読む | DOCS |
| REVIEW-1214 | review の文脈 ssot-trace は、項目と、それに結ばれた断片と試験の本文を渡す | REVIEW |
| REVIEW-1215 | ssot-trace の review の記録は、項目・断片・試験の本文が変わると古くなる | REVIEW |
| REVIEW-1216 | 不一致の解消に要る見直しの記録を、要求の変更とコードの変更で別にする | REVIEW |
| TYPE-10 | 互いに排他と宣言した項目が同時に有効である事を失敗にする | TYPE |
| VALUE-3 | ソースコードと SSOT の矛盾に、項目の値・エラーの名前とコードの食い違いを含める | VALUE |
| ROLE-1 | 役割をエージェントに割り当てる仕組みは、役割ごとの依頼の形と結果の受け渡しの形を持つ | ROLE |
| ROLE-2 | 役割と、1 人が兼ねてはいけない役割の組は、標準の型 speckeeper.role の Instance に書く | ROLE |
| ROLE-3 | check は、照合の済んだ署名の鍵の指紋を、役割の宣言と照らす | ROLE |
| ROLE-4 | 役割の検査は、照合の済んだ署名だけを受け取る | ROLE |
| DOCS-6 | API の説明を、型情報とコメントから機械的に生成して差し込む | DOCS |
| DOCS-7 | 文書の例のコードを、試験の file の区間から差し込む | DOCS |
| TRACE-18 | 試験の file の補助は、同じ file の試験が確かめる ID に結ぶ | TRACE |
| TRACE-19 | 実装の断片の @implements は、設計・細かい決め・要求を指せる | TRACE |
| TYPE-11 | 型が宣言していない欄を失敗にする | TYPE |
| COVER-10 | 受け入れ条件の網羅を、失敗にするか数えるだけにするかを設定で選ぶ | COVER |
| DOCS-8 | md の実装の印を、その md が実装する ID として読む | DOCS |
| CONFIG-1 | ssot の設定の知らない欄と、違う形の値を失敗にする | CONFIG |
| CHECK-606 | annotation の source は、コメントの注釈から spec ID を読む | CHECK |
| CHECK-607 | check --coverage は、関係をたどる網羅と閾値で成否を決める | CHECK |
| CHECK-608 | モデルの lookupKeys で、source の種類ごとに探す名前を変える | CHECK |
| CHECK-609 | check は、text と同じ判定を JSON でも出す | CHECK |
| COMMON-108 | scaffold は、Markdown の Mermaid の flowchart を読む | COMMON |
| COMMON-109 | scaffold は、辺の題を関係の種別に読み替え、合わない辺を警告する | COMMON |
| COMMON-110 | scaffold は、subgraph の題から model のレベルを決める | COMMON |
| COMMON-111 | scaffold は、--format の形で spec の data の file を書く | COMMON |
| COMMON-112 | new は、次の番号の ID を持つ要素の file を 1 つ作る | COMMON |
| COMMON-113 | 契約に合わない引数の組み合わせを、command を動かす前に失敗にする | COMMON |
| CONFIG-2 | 設定の中の相対の path は、設定の file の folder から読む | CONFIG |
| CONFIG-3 | 在るのに読めない設定の file を失敗にする | CONFIG |
| IMPACT-704 | insights は、spec の関係を ExternalInsight の JSON で出す | IMPACT |
| IMPACT-705 | impact は、SSOT の要求の関係と、結ばれたコードと試験の場所を出す | IMPACT |
| IMPACT-706 | impact は、コードの場所と試験の名前からも、紐づく要求を出す | IMPACT |
| LINT-403 | lint は、結果を text・json・github の形で出す | LINT |
| LINT-404 | 登録したモデルの spec が 1 件も無い事を知らせる | LINT |
| LLM-1105 | LLM の command は、設定と入力の誤りを終了コード 2 で終える | LLM |
| LLM-1106 | 入力の全部が prompt に在る LLM の command は、道具を渡さない | LLM |
| SSOT-1301 | speckeeper 自身の設計を、ssot-contracts で検査する | SSOT |
| SSOT-1302 | この repository の設計の、機械が読む形を specs/ に生成して package に含める | SSOT |
| TRACE-20 | 要求がユースケースを名指すことを、設定で求める | TRACE |
| TRACE-21 | 役の glob は、1 つの file に 1 つの役を与え、何も選ばない glob を失敗にする | TRACE |
| TRACE-22 | fragments の無い設定では、annotation の source と試験の結果で要求を照合する | TRACE |
| TRACE-23 | ソースコードと分からない file を、要約で種類ごとに数える | TRACE |
| TRACE-24 | SSOT の照合の失敗は、種類ごとに決まった code を持ち、code ごとの見本で必ず見つかる | TRACE |
| TRACE-25 | 入力を受ける要求に、正常でない入力の受け入れ条件を求める | TRACE |
| TRACE-26 | 共通の物を持つのに関係を決めていない要求の組を、手がかりごとに数える | TRACE |
| TRACE-28 | 要求どうしの文の矛盾を読んだ結果を記録し、解消の記録が無い間は失敗にする | TRACE |
| TRACE-27 | Contract と schema の file を、path で名指した時だけ、設計の実装に数える | TRACE |
| TYPE-12 | 要求・ユースケース・用語は、意味を持つ欄だけを必須にする | TYPE |
| COMMON-114 | 共通の語彙の型を公開する（優先度とリンクは schema も） | COMMON |
| LINT-405 | TypeScript で書いた spec を、モデルの schema で検査する | LINT |
| CONFIG-4 | 利用者の TypeScript を、事前の build なしに読む | CONFIG |
| LLM-1107 | agents は、解決した agent の定義を出力する | LLM |
| BUILD-303 | 製品が動かす検査と雛形を、契約から事前に生成する | BUILD |
| BUILD-304 | 内容の変わった file だけを書き、作成・更新・変更なしを数える | BUILD |
| DOCS-14 | 差し込んだ SSOT の文が、SSOT の今の文と違う md を失敗にする | DOCS |
| DOCS-9 | 生成した SSOT の節を、embedoc で文書に差し込む | DOCS |
| DOCS-10 | file の行の範囲を、embedoc で文書に差し込む | DOCS |
| DOCS-11 | 命令の表を、命令の仕様から生成して文書に差し込む | DOCS |
| DOCS-12 | 文書に出す項目の並びと組は契約の操作が決め、雛形は文章の組み立てだけをする | DOCS |
| DOCS-13 | 章の間の区切り線を、embedoc の部品で書く | DOCS |

## Non-Functional

| ID | Title | Area |
|----|-------|------|
| PERFORMANCE-001 | Command Execution Time | PERFORMANCE |
| PORTABILITY-002 | Node.js Compatibility | PORTABILITY |
| PORTABILITY-003 | Multi-OS Support | PORTABILITY |
| EXTENSIBILITY-004 | User-defined Models | EXTENSIBILITY |
| EXTENSIBILITY-005 | Input Format Diversity | EXTENSIBILITY |
| EXTENSIBILITY-006 | Rule Extensibility | EXTENSIBILITY |
| TRANSPARENCY-007 | Error Message Clarity | TRANSPARENCY |
| COMPATIBILITY-008 | TypeScript Compatibility | COMPATIBILITY |
| COMPATIBILITY-009 | ESM Support | COMPATIBILITY |
| COMPATIBILITY-010 | 公開した名前を、消すと決めるまで残す | COMPATIBILITY |
| DEPLOYABILITY-010 | npm Distribution | DEPLOYABILITY |
| TESTABILITY-011 | CLI Test Infrastructure | TESTABILITY |
| TESTABILITY-012 | CLI Command Test Coverage | TESTABILITY |
| TESTABILITY-013 | Test-Specification Traceability | TESTABILITY |
| TESTABILITY-014 | CLI Definition-Implementation Consistency | TESTABILITY |
| TESTABILITY-015 | CLI Backward Compatibility | TESTABILITY |
| RELIABILITY-016 | Lint Without Network or LLM Credentials | RELIABILITY |
| RELIABILITY-017 | Deterministic Review Packets | RELIABILITY |
| DEPLOYABILITY-011 | bin の bundle は、任意の依存の無い folder でも動く | DEPLOYABILITY |
| DEPLOYABILITY-012 | 版の番号は、package.json の version だけから取る | DEPLOYABILITY |
| DEPLOYABILITY-013 | 依存の脆弱性の更新が、新しい脆弱性を入れない事を確かめる | DEPLOYABILITY |
| PORTABILITY-004 | path の pattern を、1 つの規則で file に展開する | PORTABILITY |
| TESTABILITY-018 | ソースを eslint の規則で検査する | TESTABILITY |

## Constraints

| ID | Title | Area |
|----|-------|------|
| TECHNICAL-001 | Minimize External Dependencies | TECHNICAL |
| USABILITY-002 | Zero-config Startup | USABILITY |
| SCOPE-003 | No Implementation Code Generation | SCOPE |
| SCOPE-004 | Respect External SSOT | SCOPE |
| SCOPE-005 | DO-178C・LOBSTER と同じ水準の追跡と検証は、規格への適合を表さない | SCOPE |

---

## COMMON-100: Common Requirements (All Models)

**Derived from**: record | **Area**: COMMON

Defines common requirements that apply to all models.

### Acceptance Criteria

- **COMMON-100-01**: All child requirements (COMMON-101, COMMON-102, COMMON-104) are satisfied [review]

---

## COMMON-101: ID Management

**Derived from**: record | **Area**: COMMON

All model elements have a unique `id` and provide ID-based reference and consistency checking

### Rationale

To prevent ID duplication, ensure reference integrity, and maintain traceability

### Acceptance Criteria

- **COMMON-101-01**: All model elements have a unique id [test]
- **COMMON-101-02**: id follows conventions (e.g., REQ-OBS-001, ENT-ORDER, COMP-API) [test]
- **COMMON-101-03**: References are expressed by ID and reference integrity checking is provided [test]
- **COMMON-101-04**: ID changes detect all reference locations via reference integrity check (lint) [test]

---

## COMMON-102: Phase Management

**Derived from**: record | **Area**: COMMON

Set phase (REQ/HLD/LLD/OPS) on models and verify phase gates

### Rationale

To ensure no items requiring resolution in subsequent phases remain

### Acceptance Criteria

- **COMMON-102-01**: Phase can be handled as REQ | HLD | LLD | OPS [test]
- **COMMON-102-02**: Can set phase in model definition and verify phase gate [test]
- **COMMON-102-03**: TBD is allowed/prohibited at specified phase [test]

---

## COMMON-104: Model Definition

**Derived from**: record | **Area**: COMMON

Define and register project-specific models in TypeScript

### Rationale

To define project-specific models (Requirement, Entity, Screen, Runbook, etc.) in a unified way

### Acceptance Criteria

- **COMMON-104-01**: Can define models by inheriting from Model base class [test]
- **COMMON-104-02**: Can define runtime validation with Zod schema [test]
- **COMMON-104-03**: Can define model-specific lint rules [test]
- **COMMON-104-04**: Can define model-specific renderers (text output functions) [test]
- **COMMON-104-05**: Can define external SSOT consistency checkers (optional) [test]
- **COMMON-104-06**: Can register as models: [...] in speckeeper.config.ts [demo]
- **COMMON-104-07**: Registered models become targets of lint/build/drift/check [test]
- **COMMON-104-08**: Can set modelLevel on models to enable relation constraint verification [test]
- **COMMON-104-09**: Can get model level (L0/L1/L2/L3) via Model.level property [test]

---

## COMMON-105: Project Initialization

**Derived from**: record | **Area**: COMMON

Initialize a new speckeeper project with starter templates and basic model definitions

### Rationale

To provide a quick start experience for new users by generating project structure, configuration, and basic model definitions

### Acceptance Criteria

- **COMMON-105-01**: speckeeper init creates design/ directory structure [test]
- **COMMON-105-02**: speckeeper init generates speckeeper.config.ts with default settings [test]
- **COMMON-105-03**: speckeeper init generates package.json with type: module and dependencies [test]
- **COMMON-105-04**: speckeeper init generates tsconfig.json for TypeScript support [test]
- **COMMON-105-05**: speckeeper init generates basic model definitions in design/_models/ [test]
- **COMMON-105-06**: speckeeper init generates sample specification files [test]
- **COMMON-105-07**: Generated project passes speckeeper lint without errors [test]
- **COMMON-105-08**: Generated project passes typecheck without errors [test]
- **COMMON-105-09**: speckeeper init --force overwrites existing files [test]
- **COMMON-105-10**: speckeeper init skips package.json if it already exists (without --force) [test]

---

## COMMON-106: Artifact Class-Based Scaffold

**Derived from**: record | **Area**: COMMON

Scaffold generates model files from a common base template based on artifact class specified in mermaid flowchart, replacing fixed node-to-template mappings

### Rationale

To eliminate fixed template mappings (NODE_ALIAS, TEMPLATE_META, CHECKER_ALIAS) and enable flexible artifact type addition via class specification

### Acceptance Criteria

- **COMMON-106-01**: Scaffold recognizes artifact class on mermaid flowchart nodes and generates model files from a common base template [test]
- **COMMON-106-02**: Artifact class is used for: (1) aggregating same-class nodes into one model file, (2) deriving model/file names from class name, (3) selecting checker bindings for external nodes [test]
- **COMMON-106-03**: Multiple nodes with same artifact class are aggregated into a single model file [test]
- **COMMON-106-04**: Nodes without artifact class are generated with base template using node ID as model name [test]
- **COMMON-106-05**: Model name is PascalCase of node ID/class name, file name is kebab-case (e.g., class "requirement" → Model "Requirement", file "requirement.ts") [test]
- **COMMON-106-06**: NODE_ALIAS (fixed node ID to template mapping) is removed [test]
- **COMMON-106-07**: TEMPLATE_META (fixed template name to level/type/filename registry) is removed [test]
- **COMMON-106-08**: CHECKER_ALIAS (fixed external node ID to checker template mapping) is removed [test]
- **COMMON-106-09**: Fixed model template functions (requirement.ts, usecase.ts, term.ts, etc.) are removed; only base template remains [test]

---

## COMMON-107: Core-Provided Model Factories

**Derived from**: record | **Area**: COMMON

speckeeper core provides generic lint rule, exporter, schema, test checker, and coverage checker factories to simplify model definitions

### Rationale

To reduce model definition verbosity by extracting common patterns into reusable core-provided factories

### Acceptance Criteria

- **COMMON-107-01**: Core provides generic lint rule factories: field required check, array min length check, ID format check, child element ID format check [test]
- **COMMON-107-02**: Core provides generic exporter factories: markdown single exporter (declarative title/metadata/section), markdown index exporter (declarative table columns) [test]
- **COMMON-107-03**: Core provides common schema base (id, name, description, relations) that models extend with custom fields [test]
- **COMMON-107-04**: Core provides test verification common logic (test file search, spec ID reference check, test result parsing for JSON and JUnit XML) usable by specifying test file path only [test]
- **COMMON-107-05**: Core provides relation-based coverage checker common logic (coverage calculation against all IDs of target model) [test]
- **COMMON-107-06**: All core-provided factories are optional; custom logic can coexist with core factories [test]

---

## MODEL-200: External SSOT Reference

**Derived from**: record | **Area**: MODEL

Can define references to external SSOT (OpenAPI, DDL, IaC, etc.)

### Rationale

To manage API specifications and DB definitions with external tools while ensuring model consistency

### Acceptance Criteria

- **MODEL-200-01**: Provides basic interfaces for APIRef/TableRef/IaCRef/BatchRef [test]
- **MODEL-200-02**: Can set file path and identifier for referenced target [test]
- **MODEL-200-03**: Can associate with related components and entities [test]

---

## MODEL-201: External SSOT Path Configuration

**Derived from**: record | **Area**: MODEL

External SSOT file paths (OpenAPI, DDL, test code, etc.) are configured in speckeeper.config.ts, not in mermaid flowcharts

### Rationale

To centralize runtime configuration (file paths) in config file, keeping mermaid flowcharts as scaffold-only artifacts

### Acceptance Criteria

- **MODEL-201-01**: External SSOT file paths are defined in speckeeper.config.ts via ExternalSsotPaths [test]
- **MODEL-201-02**: Mermaid flowchart is scaffold-only and does not contain runtime configuration such as file paths [review]

---

## BUILD-300: Generation (build)

**Derived from**: record | **Area**: BUILD

Generate "human-readable artifacts (docs/)" and "machine-readable artifacts (specs/)" from TS models

### Acceptance Criteria

- **BUILD-300-01**: Can output human-readable artifacts (docs/) [test]
- **BUILD-300-02**: Can output machine-readable artifacts (specs/) [test]
- **BUILD-300-03**: Manual editing of artifacts is prohibited (subject to drift check) [review]

---

## BUILD-301: Rendering Feature for External Programs

**Derived from**: record | **Area**: BUILD

Models provide text rendering functionality callable from external programs

### Rationale

To make model rendering functionality available to external programs (template engines, document generation tools, etc.)

### Acceptance Criteria

- **BUILD-301-01**: Can define rendering functions in Model class via renderers property [test]
- **BUILD-301-02**: Rendering can be invoked via common interface from external programs [test]
- **BUILD-301-03**: Rendering results switch internally based on model class [test]
- **BUILD-301-04**: Output format can be specified via format parameter [test]
- **BUILD-301-05**: Regeneration produces identical content (idempotency) [test]

---

## BUILD-302: Machine-readable Artifacts (specs/)

**Derived from**: record | **Area**: BUILD

Generate JSON Schema and requirement definitions from concept model entities

### Rationale

For use as contract definitions with external systems, validation, and input for lint/check/impact analysis

### Acceptance Criteria

- **BUILD-302-01**: Entity attributes are mapped to JSON Schema properties [test]
- **BUILD-302-02**: Can output reference resolution graph (specs/index.json) [test]

---

## LINT-400: Lint/Validation

**Derived from**: record | **Area**: LINT

Provides lint functionality to verify model consistency

### Acceptance Criteria

- **LINT-400-01**: Can verify common lint items [test]
- **LINT-400-02**: Can define and execute model-specific custom lint rules [test]

---

## LINT-401: Common Lint Items

**Derived from**: record | **Area**: LINT

Verify common lint items that apply to all models

### Rationale

ID duplication and reference inconsistencies break traceability

### Acceptance Criteria

- **LINT-401-01**: Verify IDs are not duplicated within the same type [test]
- **LINT-401-02**: Verify IDs follow conventions [test]
- **LINT-401-03**: Verify referenced targets exist [test]
- **LINT-401-04**: Verify no circular references exist [test]
- **LINT-401-05**: Verify no TBDs remain at specified phase [test]
- **LINT-401-06**: Detect orphan elements (entities without relations, etc.) [test]

---

## LINT-402: Custom Lint Rules

**Derived from**: record | **Area**: LINT

Each model can define lintRules to verify model-specific constraints

### Rationale

To verify model-specific constraints (layer violations, required attributes, etc.)

### Acceptance Criteria

- **LINT-402-01**: Can set lintRules in Model definition [test]
- **LINT-402-02**: Can set severity (error/warning/info) [test]
- **LINT-402-03**: Lint results include rule ID, message, and target ID [test]

---

## DRIFT-500: Drift Check

**Derived from**: record | **Area**: DRIFT

Detect if artifacts (docs/, specs/) have been manually edited

### Rationale

To detect divergence between TS models and artifacts and maintain SSOT principle

### Acceptance Criteria

- **DRIFT-500-01**: After build execution, detect differences between generated docs//specs/ and committed files [test]
- **DRIFT-500-02**: Fail CI when differences are found [test]
- **DRIFT-500-03**: Output message prompting to "regenerate and commit" [test]
- **DRIFT-500-04**: Manual editing of artifacts is prohibited (detected by drift) [review]

---

## CHECK-600: External SSOT Consistency Check

**Derived from**: record | **Area**: CHECK

Verify consistency between TS models (external SSOT references) and external SSOT (OpenAPI, DDL, IaC, etc.)

### Acceptance Criteria

- **CHECK-600-01**: Existence check (referenced items exist in external artifacts) [test]
- **CHECK-600-02**: Type check (expected type/class/category matches) [test]
- **CHECK-600-03**: Constraint check (non-functional/guardrails are satisfied) [test]

---

## CHECK-601: Three Categories of Consistency Check

**Derived from**: record | **Area**: CHECK

All external SSOT consistency checks are uniformly composed of existence, type, and constraint categories

### Acceptance Criteria

- **CHECK-601-01**: Existence: Referenced items exist in external artifacts [test]
- **CHECK-601-02**: Type: Expected type/class/category matches [test]
- **CHECK-601-03**: Constraints: Non-functional/guardrails are satisfied [test]

---

## CHECK-602: Check Command

**Derived from**: record | **Area**: CHECK

Provide CLI command to execute external SSOT consistency check

### Rationale

Since consistency checks are implemented per model, filter by model name

### Acceptance Criteria

- **CHECK-602-01**: speckeeper check runs external SSOT consistency check for all models [test]
- **CHECK-602-02**: speckeeper check [type] scans only the configured sources of that type (openapi, ddl, annotation, or a custom source type) [test]
- **CHECK-602-03**: Type argument corresponds to check categories, not model IDs [review]
- **CHECK-602-04**: Only models with externalChecker are targeted [test]

---

## CHECK-603: External Checker

**Derived from**: record | **Area**: CHECK

Each model can define externalChecker to implement consistency check with external SSOT

### Rationale

Clarify model responsibilities by including external SSOT consistency check logic in model definition

### Acceptance Criteria

- **CHECK-603-01**: Can set externalChecker in Model definition [test]
- **CHECK-603-02**: externalChecker includes target file reading and check logic [test]
- **CHECK-603-03**: Check results include success, errors, warnings [test]
- **CHECK-603-04**: speckeeper check command auto-detects and runs models with externalChecker [test]

---

## CHECK-604: Coverage Verification

**Derived from**: record | **Area**: CHECK

Use Model class coverageChecker to verify cross-model coverage

### Rationale

To verify cross-model consistency (coverage) and prevent gaps

### Acceptance Criteria

- **CHECK-604-01**: Execute coverage verification with speckeeper check --coverage [test]
- **CHECK-604-02**: Define coverageChecker interface in Model class [test]
- **CHECK-604-03**: Auto-detect and execute models with coverageChecker [test]
- **CHECK-604-04**: Calculate and display coverage rate (%) [test]
- **CHECK-604-05**: List uncovered items [test]

---

## CHECK-605: Model-Integrated Check Architecture

**Derived from**: record | **Area**: CHECK

External SSOT and test verification logic is integrated into _models/ definitions, eliminating the separate _checkers/ directory

### Rationale

To consolidate check logic with model definitions, reducing management overhead and ensuring model-check consistency

### Acceptance Criteria

- **CHECK-605-01**: Scaffold does not generate _checkers/ directory [test]
- **CHECK-605-02**: Verification logic is included in _models/ model definitions [test]
- **CHECK-605-03**: speckeeper check uses verification logic from _models/ model definitions only [test]
- **CHECK-605-04**: speckeeper check does not reference _checkers/ directory [test]
- **CHECK-605-05**: Checker template functions (src/scaffold/templates/checkers/) are removed; checker logic moves to core DSL (src/core/dsl/) [test]

---

## IMPACT-700: Change Impact Analysis

**Derived from**: record | **Area**: IMPACT

Analyze and list impact scope when IDs change

### Rationale

To understand the impact of changes in advance and support safe refactoring

### Acceptance Criteria

- **IMPACT-700-01**: Analyze and list impact scope with speckeeper impact {ID} [test]
- **IMPACT-700-02**: Define relations between models and track associations [test]
- **IMPACT-700-03**: Reference depth (--depth) can be specified [test]
- **IMPACT-700-04**: Display impacted specs, components, and documents [test]

---

## IMPACT-701: Inter-model Relations

**Derived from**: record | **Area**: IMPACT

Define relations between models to enable impact scope tracking

### Rationale

Explicitly defining relations between models improves change impact analysis accuracy

### Acceptance Criteria

- **IMPACT-701-01**: Can define relations via relations property in model definition [test]
- **IMPACT-701-02**: Provides standard relation types [review]
- **IMPACT-701-03**: Relations are used as input for impact analysis [test]
- **IMPACT-701-04**: Define source/target model level constraints per relation type [test]
- **IMPACT-701-05**: Level violations and circular references can be detected by lint [test]

---

## IMPACT-702: Verified-By / Verifies Relation Types

**Derived from**: record | **Area**: IMPACT

Add verifiedBy relation type (spec→test code) and redefine verifies (test code→implementation code) for semantic accuracy

### Rationale

To express spec-test-implementation relationships with semantically accurate relation names instead of overloading implements

### Acceptance Criteria

- **IMPACT-702-01**: verifiedBy is added as RelationType with edge category "check" (spec→test code direction) [test]
- **IMPACT-702-02**: verifies is redefined as "test code tests implementation code" (test→implementation direction) [test]
- **IMPACT-702-03**: verifiedBy between speckeeper→speckeeper nodes produces a warning [test]
- **IMPACT-702-04**: Same source node can have both implements and verifiedBy edges, each verified independently [test]
- **IMPACT-702-05**: verifies (typically external→external) is recognized for traceability but not a checker generation target [test]

---

## IMPACT-703: Edge Type-Specific Relation Schema

**Derived from**: record | **Area**: IMPACT

implements and verifiedBy relations have edge-type-specific schemas (ImplementsRelationSchema, VerifiedByRelationSchema) with additional properties beyond target ID

### Rationale

To define structured relation data (path, target type, etc.) per edge type instead of using generic relation schema

### Acceptance Criteria

- **IMPACT-703-01**: implements and verifiedBy have edge-type-specific schemas with additional properties (path, target type, etc.) [test]
- **IMPACT-703-02**: Scaffold generates checker binding guidance comments when implements/verifiedBy edges are detected [test]
- **IMPACT-703-03**: Edge-type-specific relation schemas are provided by core; no manual definition needed in model definitions [test]

---

## EXPORT-800: Artifact Export (optional)

**Derived from**: record | **Area**: EXPORT

Output aggregated JSON for machine processing

### Acceptance Criteria

- **EXPORT-800-01**: Can output aggregated JSON for machine processing (specs/index.json) [test]
- **EXPORT-800-02**: Can be used for future tool integration (dashboards, requirement lists, progress visualization) [review]

---

## CHECK-1000: External Checker Implementation

**Derived from**: record | **Area**: CHECK

speckeeper check validates the specs against OpenAPI and DDL files through the global scan of the sources declared in speckeeper.config.ts (the openapi and ddl scanners) and the deepValidation of the models, which replaced the per-model checker factories

### Acceptance Criteria

- **CHECK-1000-01**: All child requirements (CHECK-1001~CHECK-1019) are satisfied [review]

---

## CHECK-1001: OpenAPI YAML/JSON Parsing

**Derived from**: record | **Area**: CHECK

The openapi scanner reads a source file whose name ends with .json as JSON and any other source file as YAML

### Acceptance Criteria

- **CHECK-1001-01**: YAML format OpenAPI files are parsed successfully [test]
- **CHECK-1001-02**: JSON format OpenAPI files are parsed successfully [test]

---

## CHECK-1002: OpenAPI Spec ID Verification

**Derived from**: record | **Area**: CHECK

The openapi scanner finds a spec ID by operationId, path segment, schema name and x-spec-id

### Acceptance Criteria

- **CHECK-1002-01**: Spec ID found via operationId [test]
- **CHECK-1002-02**: Spec ID found via exact path segment match [test]
- **CHECK-1002-03**: Spec ID found via schema name [test]
- **CHECK-1002-04**: Spec ID found via x-spec-id extension [test]

---

## CHECK-1003: OpenAPI Missing Spec ID Warning

**Derived from**: record | **Area**: CHECK

check warns that a spec ID is not found in any configured source for each spec ID that no source holds and that transitive coverage does not cover; the warning alone does not fail the run

### Acceptance Criteria

- **CHECK-1003-01**: Warning reported when spec ID is not found [test]

---

## CHECK-1004: OpenAPI Method Check

**Derived from**: record | **Area**: CHECK

With the deepValidation of its model, an openapi match is checked for the HTTP method that the mapper names; a path that has other methods only is warned as a method mismatch

### Acceptance Criteria

- **CHECK-1004-01**: Method check is opt-in via mapper config [test]
- **CHECK-1004-02**: Warning reported for method mismatch [test]

---

## CHECK-1005: OpenAPI Parameter/Response Check

**Derived from**: record | **Area**: CHECK

With the deepValidation of its model, an openapi match is checked for the parameter names and the response property names and types that the mapper names; types are compared by containment

### Acceptance Criteria

- **CHECK-1005-01**: Parameter check is opt-in via mapper config [test]
- **CHECK-1005-02**: Response property check is opt-in via mapper config [test]
- **CHECK-1005-03**: Type containment is used for type comparison [test]

---

## CHECK-1006: OpenAPI Mismatch Warnings

**Derived from**: record | **Area**: CHECK

The deep validation of an openapi match warns for a missing or other HTTP method, a missing parameter, a missing response property and a type that does not contain the type of the spec

### Acceptance Criteria

- **CHECK-1006-01**: Warning for missing/wrong HTTP method [test]
- **CHECK-1006-02**: Warning for missing request parameter [test]
- **CHECK-1006-03**: Warning for missing response property [test]
- **CHECK-1006-04**: Warning for type mismatch [test]

---

## CHECK-1007: OpenAPI File Not Found Error

**Derived from**: record | **Area**: CHECK

A pattern of the paths of a source that matches no file is an error of check (Source file not found)

### Acceptance Criteria

- **CHECK-1007-01**: Error reported with missing file path [test]

---

## CHECK-1008: OpenAPI Parse Failure Error

**Derived from**: record | **Area**: CHECK

An openapi source file that cannot be parsed or holds no document is an error of check (Failed to load)

### Acceptance Criteria

- **CHECK-1008-01**: Error reported for invalid YAML [test]
- **CHECK-1008-02**: Error reported for empty file [test]

---

## CHECK-1009: SQL DDL Parsing

**Derived from**: record | **Area**: CHECK

The ddl scanner parses DDL with node-sql-parser and extracts the tables with their columns and column types

### Acceptance Criteria

- **CHECK-1009-01**: DDL parsed with node-sql-parser [test]
- **CHECK-1009-02**: Table names, column names, and column types extracted [test]

---

## CHECK-1010: SQL Table Existence Check

**Derived from**: record | **Area**: CHECK

The ddl scanner finds a spec ID (or its lookup key) as a table name, case-insensitive and with the schema prefix stripped

### Acceptance Criteria

- **CHECK-1010-01**: Warning when referenced table is missing [test]

---

## CHECK-1011: SQL Column Existence Check

**Derived from**: record | **Area**: CHECK

With the deepValidation of its model, a ddl match is checked for the columns that the mapper names; a missing column is warned

### Acceptance Criteria

- **CHECK-1011-01**: Warning when referenced column is missing [test]
- **CHECK-1011-02**: Column check skipped when table is missing [test]

---

## CHECK-1012: SQL Type Consistency Check

**Derived from**: record | **Area**: CHECK

With the deepValidation of its model and checkTypes, a column type is checked by containment

### Acceptance Criteria

- **CHECK-1012-01**: Type check is opt-in via checkTypes config [test]
- **CHECK-1012-02**: Wider DDL type accepted (SMALLINT→INT OK) [test]
- **CHECK-1012-03**: Narrower DDL type produces warning (INT→SMALLINT NG) [test]

---

## CHECK-1013: SQL Checker Warnings

**Derived from**: record | **Area**: CHECK

A table that no ddl source holds is warned as a spec ID not found in any configured source; with the deepValidation of its model, a missing column and a column type that does not contain the type of the spec are warned

### Acceptance Criteria

- **CHECK-1013-01**: Warning for missing table [test]
- **CHECK-1013-02**: Warning for missing column [test]
- **CHECK-1013-03**: Warning for type mismatch [test]

---

## CHECK-1014: SQL File Not Found Error

**Derived from**: record | **Area**: CHECK

A pattern of the paths of a ddl source that matches no file is an error of check (Source file not found), as for every source

### Acceptance Criteria

- **CHECK-1014-01**: Error reported with missing file path [test]

---

## CHECK-1015: SQL Parse Failure Graceful Degradation

**Derived from**: record | **Area**: CHECK

When node-sql-parser rejects a DDL file, the ddl scanner extracts the tables with a regular expression and warns that it fell back

### Acceptance Criteria

- **CHECK-1015-01**: Regex fallback used when parser fails [test]
- **CHECK-1015-02**: Warning emitted for parse fallback [test]

---

## CHECK-1016: Checker Pattern Consistency

**Derived from**: record | **Area**: CHECK

The global scan treats every source the same way: it lists the files of the paths, loads each file and lets the scanner of the source type find the spec IDs

### Acceptance Criteria

- **CHECK-1016-01**: OpenAPI checker follows file→parse→verify pattern [test]
- **CHECK-1016-02**: SQL checker follows file→parse→verify pattern [test]

---

## CHECK-1017: Source Path Fallback

**Derived from**: record | **Area**: CHECK

Both checkers use sourcePath from checker config, falling back to hardcoded defaults

### Acceptance Criteria

- **CHECK-1017-01**: Config sourcePath used when provided [test]
- **CHECK-1017-02**: Default path used when no config [test]

---

## CHECK-1018: Minimal New Dependencies

**Derived from**: record | **Area**: CHECK

Only node-sql-parser added as new runtime dependency (>100K weekly downloads)

### Acceptance Criteria

- **CHECK-1018-01**: Only node-sql-parser added as new dependency [review]

---

## CHECK-1019: Checker Documentation Accuracy

**Derived from**: record | **Area**: CHECK

The README describes the sources of the global scan, the built-in scanners and their deep validation, and scaffold-mermaid-spec.md describes the entries under sources that the checker binding comments point to

### Acceptance Criteria

- **CHECK-1019-01**: README checker table describes validation levels [review]
- **CHECK-1019-02**: scaffold-mermaid-spec.md Section 7 describes validation levels [review]

---

## LLM-1100: LLM-Powered Requirement Audit

**Derived from**: record | **Area**: LLM

Provide LLM-based semantic quality audit for requirement definitions, detecting verifiability issues, ambiguity, granularity problems, terminology inconsistency, and design-mixing

### Rationale

Static lint rules cannot detect semantic issues such as ambiguous wording or design details mixed into requirements; LLM review complements structural checks

### Acceptance Criteria

- **LLM-1100-01**: audit-requirements command constructs a prompt from all registered specs and sends it to configured LLM adapter [test]
- **LLM-1100-02**: Audit report includes findings with severity (error/warning/info) and affected spec IDs [test]
- **LLM-1100-03**: --show-prompt outputs the constructed prompt without calling LLM [test]
- **LLM-1100-04**: --fail-on controls minimum severity that causes non-zero exit [test]
- **LLM-1100-05**: Report format is selectable via --report-format (json, text, yaml) [test]

---

## LLM-1101: LLM-Powered Trace Link Proposal

**Derived from**: record | **Area**: LLM

Propose candidate traceability links between specs with confidence scores and rationale using LLM analysis

### Rationale

Manual traceability maintenance is error-prone; LLM can identify semantically related specs that humans may overlook

### Acceptance Criteria

- **LLM-1101-01**: propose-trace-links command analyzes all specs and proposes missing trace links [test]
- **LLM-1101-02**: Each proposed link includes source ID, target ID, relation type, confidence score, and rationale [test]
- **LLM-1101-03**: --show-prompt outputs the constructed prompt without calling LLM [test]

---

## LLM-1102: LLM-Powered Impact Explanation

**Derived from**: record | **Area**: LLM

Translate impact analysis JSON output into human-readable explanation for PM/executive audiences using LLM

### Rationale

Raw impact analysis JSON is not consumable by non-technical stakeholders; LLM can generate natural language summaries

### Acceptance Criteria

- **LLM-1102-01**: explain-impact command reads impact analysis JSON from stdin [test]
- **LLM-1102-02**: Output is a human-readable explanation suitable for PM/executive audiences [review]
- **LLM-1102-03**: --show-prompt outputs the constructed prompt without calling LLM [test]

---

## LLM-1103: LLM-Powered Acceptance Criteria Proposal

**Derived from**: record | **Area**: LLM

Propose testable acceptance criteria in Given/When/Then format for specified specs using LLM

### Rationale

Writing testable acceptance criteria is time-consuming; LLM can propose initial criteria that humans refine

### Acceptance Criteria

- **LLM-1103-01**: propose-acceptance-criteria command generates criteria for specified spec IDs (or all) [test]
- **LLM-1103-02**: Proposed criteria follow Given/When/Then format [review]
- **LLM-1103-03**: --show-prompt outputs the constructed prompt without calling LLM [test]

---

## CONVERSION-1104: TypeScript to YAML Conversion

**Derived from**: record | **Area**: CONVERSION

Convert TypeScript spec data files to equivalent YAML format, enabling non-TypeScript workflows and interoperability

### Rationale

YAML input lowers participation barriers for non-developers (EXTENSIBILITY-005) and enables interoperability with external tools

### Acceptance Criteria

- **CONVERSION-1104-01**: convert command reads a TS file exporting a SpecModule via defineSpecs() and writes equivalent YAML [test]
- **CONVERSION-1104-02**: Output defaults to same filename with .yaml extension [test]
- **CONVERSION-1104-03**: --output allows specifying a custom output path [test]
- **CONVERSION-1104-04**: --dry-run previews conversion without writing files [test]

---

## REVIEW-1200: Review Check Declaration

**Derived from**: record | **Area**: REVIEW

Declare per-target LLM review checks with target selection, context provider, prompt, output schema, model class, and optional verifier

### Rationale

Project-wide LLM audits (LLM-1100) cannot scale to large designs, cannot be tied to individual specs, and leave no record that lint or CI can consume

### Acceptance Criteria

- **REVIEW-1200-01**: Checks are declared in config review.checks or in a Model's reviewChecks [test]
- **REVIEW-1200-02**: A check's select() returns targets with their spec IDs; default is one target per spec of the model [test]
- **REVIEW-1200-03**: A check's output is built with defineReviewOutput; projects can add only extra and findingExtra fields [test]

---

## REVIEW-1201: Review Context Provider

**Derived from**: record | **Area**: REVIEW

Build the LLM context for one target and report the spec IDs and files it read

### Acceptance Criteria

- **REVIEW-1201-01**: build() may be sync or async and returns body, inputs, and optional files [test]
- **REVIEW-1201-02**: The built-in relations provider reuses the impact traversal over the same reference graph, with configurable depth, relation types, and edge filter, in a stable order [test]

---

## REVIEW-1202: Review Packet Hash

**Derived from**: record | **Area**: REVIEW

Hash the packet from check id, prompt, output JSON Schema, context body, file contents, and verifier prompt, excluding the model

### Acceptance Criteria

- **REVIEW-1202-01**: Identical specs and config produce identical hashes across OS, time, and concurrency [test]
- **REVIEW-1202-02**: --show-packet prints the packet without calling the LLM [test]
- **REVIEW-1202-03**: The judge signature (adapter, model, verifier model) is recorded separately from the packet hash [test]

---

## REVIEW-1203: Review Judge Execution

**Derived from**: record | **Area**: REVIEW

Run each packet through @aaac/runtime runTask with a read-only reviewer agent, no tools, and the check's output schema

### Acceptance Criteria

- **REVIEW-1203-01**: The adapter is created with tools [] and an empty temporary cwd [test]
- **REVIEW-1203-02**: Schema mismatches get one follow-up correction; persistent mismatches are reported as failures [test]
- **REVIEW-1203-03**: On usage-limit or rate-limit responses, no new calls start and completed records are kept [test]
- **REVIEW-1203-04**: Token usage from TaskRunResult, including input read from and written to the prompt cache, is stored in the record [test]
- **REVIEW-1203-05**: Every judge call, and a short check call made before judging, has a time limit (review.timeoutSeconds, default 600); a judge that does not answer is stopped with its process and reported as an adapter error (exit 12), and records already written are kept [test]
- **REVIEW-1203-06**: On an Apple silicon Mac with an x64 Node.js, review stops before judging with the reason and the fix, unless review.claudeExecutable is set; --dry-run, --show-packet and --emit are not stopped [test]
- **REVIEW-1203-07**: review.claudeExecutable sets the Claude Code executable the claude adapter runs [test]

---

## REVIEW-1204: Review Credential Policy

**Derived from**: record | **Area**: REVIEW

Classify adapter credentials before calling the LLM, skip the run when no credentials are available, and optionally refuse API-key billing

### Rationale

CI and other environments without credentials must not fail on review, while local runs must not silently fall back to unintended API-key billing

### Acceptance Criteria

- **REVIEW-1204-01**: With CI set and no credential variables, review exits 0 without touching records and reports the skip [test]
- **REVIEW-1204-02**: --require-judge turns an unavailable judge into exit code 14 [test]
- **REVIEW-1204-03**: With allowApiKey false and an API key present, review exits 13 without calling the LLM [test]
- **REVIEW-1204-04**: Rejected credentials (such as an expired login) are found by the check call before judging and handled like missing credentials (exit 0, or 14 with --require-judge), with how to log in again; a rejection while judging is an adapter error that also says how to log in again [test]

---

## REVIEW-1205: Review Output Schema

**Derived from**: record | **Area**: REVIEW

Provide a common finding shape (code, severity, message, subject, location, evidence, suggestion) owned by speckeeper, let projects add fields only through defineReviewOutput, and treat unknown IDs or quotes not found in the packet as a schema mismatch

### Acceptance Criteria

- **REVIEW-1205-01**: Severity uses the lint scale (error, warning, info) [test]
- **REVIEW-1205-02**: Unknown spec IDs in subject or evidence are handled as a schema mismatch (one follow-up, then target failure) [test]
- **REVIEW-1205-03**: A location.quote not contained in the packet context after whitespace normalization is handled as a schema mismatch [test]

---

## REVIEW-1206: Incremental Review Selection

**Derived from**: record | **Area**: REVIEW

Judge only targets whose record is missing or stale (packet hash changed, or judge signature changed under judgeChange stale) using the same staleness function as the gate; support --force, --check, --target, and --dry-run

### Acceptance Criteria

- **REVIEW-1206-01**: An unchanged target is skipped without calling the LLM [test]
- **REVIEW-1206-02**: --dry-run lists targets to run and to skip with the changed inputs as reasons, and estimates token usage from previous records (cached input included); a check without records is estimated from the packet text by character kind and the output says so [test]
- **REVIEW-1206-03**: --max-targets caps one run in a stable order so that split runs never judge a target twice [test]

---

## REVIEW-1207: Review Verifier

**Derived from**: record | **Area**: REVIEW

Optionally re-check each finding in a separate call and mark false positives without deleting them

### Acceptance Criteria

- **REVIEW-1207-01**: Findings judged false_positive keep their text and carry status false_positive and the verifier rationale [test]

---

## REVIEW-1208: Judgment Record Store

**Derived from**: record | **Area**: REVIEW

Store one deterministic YAML record per check and target, and carry finding status across re-judgments

### Acceptance Criteria

- **REVIEW-1208-01**: Records are written with stable key order and sorting [test]
- **REVIEW-1208-02**: speckeeper computes each finding's fingerprint from check, target, code, subject (or normalized quote), and sorted evidence, never from message [test]
- **REVIEW-1208-03**: dismissed requires statusNote [test]
- **REVIEW-1208-04**: Records store per-input hashes (prompt, schema, each spec, each file) used only to explain staleness [test]
- **REVIEW-1208-05**: Status carries over only for one-to-one fingerprint matches; other findings become open [test]

---

## REVIEW-1209: Review Gate in Lint

**Derived from**: record | **Area**: REVIEW

Add REVIEW-001 (missing or stale record), REVIEW-002 (open blocking finding), REVIEW-003 (orphaned record), and REVIEW-004 (judge change) to the common lint items when review is configured

### Acceptance Criteria

- **REVIEW-1209-01**: lint evaluates the gate without network access or LLM credentials [test]
- **REVIEW-1209-02**: Gate severities are configurable as error, warning, or off [test]
- **REVIEW-1209-03**: REVIEW-003 warns on records whose check or target no longer exists; review --prune removes them [test]
- **REVIEW-1209-04**: gate.judgeChange ignore, warning, and stale respectively skip, report REVIEW-004 for, and mark stale records whose judge signature differs from the configured one; review uses the same staleness function [test]

---

## REVIEW-1210: Manual Review Emit and Ingest

**Derived from**: record | **Area**: REVIEW

Emit packets for external judging and ingest schema-valid results whose packet hash still matches

### Acceptance Criteria

- **REVIEW-1210-01**: ingest rejects results whose packet hash differs from the current one; --emit and ingest take a directory relative to the project root, or an absolute one as is [test]

---

## LLM-1211: Single LLM Runtime

**Derived from**: record | **Area**: LLM

Run all LLM features through @aaac/runtime and declare it and the Claude Agent SDK as optional peerDependencies

### Rationale

agent-contracts-runtime is deprecated in favor of @aaac/runtime; two runtimes would split adapter, retry, and credential handling

### Acceptance Criteria

- **LLM-1211-01**: LLM-1100 to LLM-1103 commands execute via @aaac/runtime executeTask [test]
- **LLM-1211-02**: package.json declares @aaac/runtime as an optional peer dependency [inspection]

---

## REVIEW-1212: Review Rebaseline

**Derived from**: record | **Area**: REVIEW

Accept stale records as current without calling the LLM, keeping findings and recording the reason

### Rationale

A change to a widely shared input (prompt wording, a commonly included spec) otherwise forces every target to be judged again even when the change cannot affect the verdict

### Acceptance Criteria

- **REVIEW-1212-01**: rebaseline updates packetHash and inputHashes, keeps findings and status, and appends from, to, changedInputs, reason, at, gitHead, and gitDirty without any personal identity [test]
- **REVIEW-1212-02**: rebaseline requires --reason and skips targets that have no record [test]

---

## REVIEW-1213: Review Rules

**Derived from**: record | **Area**: REVIEW

Declare the points a review check judges as rules (code, severity, description); with rules, findings use only declared codes and take their rule's severity

### Rationale

A point written only in the prompt cannot bind the judge; a code outside it is recorded, and the judge's choice of severity makes the blocking gate depend on the judgment

### Acceptance Criteria

- **REVIEW-1213-01**: A check declares rules with a code, severity, and description; the packet lists them and its hash covers them; empty rules, malformed rules, and a code declared twice are configuration errors [test]
- **REVIEW-1213-02**: With rules, a finding code that is not a declared rule code is a schema mismatch [test]
- **REVIEW-1213-03**: With rules, the judge gives no severity and every finding is recorded with its rule's severity, including results taken in with review ingest [test]
- **REVIEW-1213-04**: A check without rules keeps the common output, where the judge chooses the code and the severity [test]

---

## SSOT-1300: SSOT Contracts Engine

**Derived from**: record | **Area**: SSOT

Validate, generate, resolve and trace the impact of SSOT Contracts (Contracts, Instances and ssot.config.yaml) read at run time, from the CLI and as a library

### Rationale

The users of the ssot-contracts CLI and library move to speckeeper, which receives the engine that reads the DSL of SSOT Contracts at run time

### Acceptance Criteria

- **SSOT-1300-01**: speckeeper ssot resolve, validate, generate and impact give the stdout, stderr, exit code and written files of the ssot-contracts commands of the same name [test]
- **SSOT-1300-02**: speckeeper/ssot exports the engine functions with the sources and ResolveError of the same engine [test]

---

## PERFORMANCE-001: Command Execution Time

**Derived from**: record | **Area**: PERFORMANCE

lint/build/drift within 1 minute for typical requirement scale (~500 items), check within 2 minutes (depends on file count)

### Acceptance Criteria

- **PERFORMANCE-001-01**: lint/build/drift within 60 seconds for 500 requirements scale [test]
- **PERFORMANCE-001-02**: check within 120 seconds for 1000 files scale [test]
- **PERFORMANCE-001-03**: build within 5 seconds for 1000 requirements, 100 entities, 50 screens [test]

---

## PORTABILITY-002: Node.js Compatibility

**Derived from**: record | **Area**: PORTABILITY

Works on Node.js (LTS)

### Acceptance Criteria

- **PORTABILITY-002-01**: Verified on Node.js 22 LTS [test]
- **PORTABILITY-002-02**: Verified on Node.js 24 LTS [test]

---

## PORTABILITY-003: Multi-OS Support

**Derived from**: record | **Area**: PORTABILITY

Avoid OS dependencies and work on Linux/macOS

### Acceptance Criteria

- **PORTABILITY-003-01**: Verified on Linux (Ubuntu) [test]
- **PORTABILITY-003-02**: Verified on macOS [test]
- **PORTABILITY-003-04**: Eliminate OS-dependent code such as path separators [review]

---

## EXTENSIBILITY-004: User-defined Models

**Derived from**: record | **Area**: EXTENSIBILITY

Users can define custom models by inheriting from Model base class

### Acceptance Criteria

- **EXTENSIBILITY-004-01**: Can define new models by inheriting from Model base class [test]
- **EXTENSIBILITY-004-02**: Can define model-specific schema, lint rules, and renderers [test]
- **EXTENSIBILITY-004-03**: Models registered in speckeeper.config.ts become targets of lint/build/check [test]

---

## EXTENSIBILITY-005: Input Format Diversity

**Derived from**: record | **Area**: EXTENSIBILITY

Allow YAML/JSON input to lower participation barriers for non-developers

### Acceptance Criteria

- **EXTENSIBILITY-005-01**: Support TypeScript DSL input [test]
- **EXTENSIBILITY-005-02**: Support YAML format input [demo]
- **EXTENSIBILITY-005-03**: Support JSON format input [demo]

---

## EXTENSIBILITY-006: Rule Extensibility

**Derived from**: record | **Area**: EXTENSIBILITY

Allow adding lint and check rules via plugin mechanism

### Acceptance Criteria

- **EXTENSIBILITY-006-01**: Custom lint rules can be added [demo]
- **EXTENSIBILITY-006-02**: Custom check rules (external SSOT verification) can be added [demo]
- **EXTENSIBILITY-006-03**: Rules are defined under Model._models/ [review]

---

## TRANSPARENCY-007: Error Message Clarity

**Derived from**: record | **Area**: TRANSPARENCY

Output errors showing requirement ID, file, and field name, providing messages that clearly show "why it failed"

### Acceptance Criteria

- **TRANSPARENCY-007-01**: Errors include requirement ID/specification ID [test]
- **TRANSPARENCY-007-02**: Errors include file path and line number (when possible) [test]
- **TRANSPARENCY-007-03**: Errors include problematic field name [test]
- **TRANSPARENCY-007-04**: Provide hints for fixes [review]

---

## COMPATIBILITY-008: TypeScript Compatibility

**Derived from**: record | **Area**: COMPATIBILITY

Type checking passes on TypeScript 5.0+

### Acceptance Criteria

- **COMPATIBILITY-008-01**: Compiles successfully on TypeScript 5.0 [test]
- **COMPATIBILITY-008-02**: No type errors in strict mode [test]

---

## COMPATIBILITY-009: ESM Support

**Derived from**: record | **Area**: COMPATIBILITY

Provided in ES Modules format

### Acceptance Criteria

- **COMPATIBILITY-009-01**: Can be imported via import statement [test]
- **COMPATIBILITY-009-02**: Tree-shaking works [inspection]

---

## COMPATIBILITY-010: 公開した名前を、消すと決めるまで残す

**Derived from**: record | **Area**: COMPATIBILITY

package の入口（`speckeeper`・`speckeeper/dsl`・`speckeeper/insight-provider`・`speckeeper/ssot`）が公開した値と型の名前は、消すと決めるまで、同じ引数・返す値・型で公開する。製品の中で使わなくなった名前も残す。lint と同じ物を判定する関数は、判定を別に実装せず、lint の検査を呼ぶ。

### Acceptance Criteria

- **COMPATIBILITY-010-01**: 公開版 0.21.1 の入口が公開した値と型の名前の全部を、同じ入口から公開する。 [test]
- **COMPATIBILITY-010-02**: 関係の段階・循環・登録簿の参照を判定する関数と、関係の種別の制約の表が、公開版 0.21.1 と同じ値を返す。 [test]

---

## DEPLOYABILITY-010: npm Distribution

**Derived from**: record | **Area**: DEPLOYABILITY

Can be distributed as npm package

### Acceptance Criteria

- **DEPLOYABILITY-010-01**: Can publish package via npm publish [demo]
- **DEPLOYABILITY-010-02**: Can install via npm install speckeeper [demo]

---

## TESTABILITY-011: CLI Test Infrastructure

**Derived from**: record | **Area**: TESTABILITY

All CLI commands have comprehensive test coverage with traceability to specifications

### Acceptance Criteria

- **TESTABILITY-011-01**: All child requirements (TESTABILITY-012~TESTABILITY-015) are satisfied [review]

---

## TESTABILITY-012: CLI Command Test Coverage

**Derived from**: record | **Area**: TESTABILITY

Each CLI command (lint, check, build, impact, drift, new) has a corresponding test file in test/cli/ with requirement ID references

### Rationale

To prevent regression bugs in CLI commands that directly affect all users and CI pipelines

### Acceptance Criteria

- **TESTABILITY-012-01**: Test files exist in test/cli/ for each CLI command (lint, check, build, impact, drift, new) [test]
- **TESTABILITY-012-02**: describe/it block names contain corresponding requirement IDs (FR-xxx) [test]
- **TESTABILITY-012-03**: CLI module statement coverage reaches 60% or above (from 0%) [test]

---

## TESTABILITY-013: Test-Specification Traceability

**Derived from**: record | **Area**: TESTABILITY

TestRef definitions in design/test-refs.yaml provide bidirectional traceability between tests and specifications

### Rationale

To ensure all acceptance criteria are covered by test cases and maintain spec-test traceability

### Acceptance Criteria

- **TESTABILITY-013-01**: TestRef definitions (TEST-020~025) exist in design/test-refs.yaml for each CLI test file [test]
- **TESTABILITY-013-02**: TestRefs are linked to corresponding command IDs via implementsCommand [test]
- **TESTABILITY-013-03**: speckeeper check succeeds for all TestRefs [test]
- **TESTABILITY-013-04**: speckeeper check --coverage achieves 100% for target acceptance criteria [test]

---

## TESTABILITY-014: CLI Definition-Implementation Consistency

**Derived from**: record | **Area**: TESTABILITY

CLI command definitions in design/cli-commands.yaml match cli-contract.yaml and generated code in src/generated/

### Rationale

To ensure specification, DSL contract, and generated implementation stay synchronized

### Acceptance Criteria

- **TESTABILITY-014-01**: All command definitions in design/cli-commands.yaml match cli-contract.yaml and generated code (parameters, subcommands, exit codes) [test]
- **TESTABILITY-014-02**: The CLI rejects an option or argument value outside the values cli-contract.yaml declares for it (enum, integer, minimum) before the command runs, and ends with the contract's input-error exit (2 where the command declares it, 1 otherwise) [test]

---

## TESTABILITY-015: CLI Backward Compatibility

**Derived from**: record | **Area**: TESTABILITY

Existing public APIs and CLI behavior are not changed by test additions

### Rationale

To ensure test strengthening does not introduce regressions

### Acceptance Criteria

- **TESTABILITY-015-01**: All existing tests continue to pass (no regression) [test]
- **TESTABILITY-015-02**: No changes to existing public API or CLI behavior [review]

---

## RELIABILITY-016: Lint Without Network or LLM Credentials

**Derived from**: record | **Area**: RELIABILITY

lint uses no network access and no LLM credentials, including the review gate

### Rationale

The review gate runs in CI, where LLM credentials are not expected

### Acceptance Criteria

- **RELIABILITY-016-01**: lint evaluates REVIEW-001 to REVIEW-004 from records and packets only, with credential variables unset [test]

---

## RELIABILITY-017: Deterministic Review Packets

**Derived from**: record | **Area**: RELIABILITY

Packets built from the same specs and config hash identically regardless of OS, time, and concurrency

### Rationale

A record is current only while its packet hash matches; a hash that varied by environment would make records stale for no reason

### Acceptance Criteria

- **RELIABILITY-017-01**: Building a packet twice, in a different order, and from CRLF prompt files gives the same hash [test]

---

## TECHNICAL-001: Minimize External Dependencies

**Derived from**: record | **Area**: TECHNICAL

Limit external dependencies to stable libraries like Zod, Commander, Chalk

### Acceptance Criteria

- **TECHNICAL-001-01**: Keep dependency package count under 20 [inspection]
- **TECHNICAL-001-02**: Use only packages with stable major versions [review]

---

## USABILITY-002: Zero-config Startup

**Derived from**: record | **Area**: USABILITY

Basic functionality works without config file

### Acceptance Criteria

- **USABILITY-002-01**: build/lint/drift works without speckeeper.config.ts [test]
- **USABILITY-002-02**: Default settings cover typical use cases [review]

---

## SCOPE-003: No Implementation Code Generation

**Derived from**: record | **Area**: SCOPE

speckeeper does not generate implementation code. API contracts and DB connection code are handled by external tools

### Acceptance Criteria

- **SCOPE-003-01**: speckeeper does not generate or modify code under src/ [test]
- **SCOPE-003-02**: API contracts (TypeScript types, routes, clients) generated by external tools from OpenAPI [review]
- **SCOPE-003-03**: DB connections (Entity types, repositories) generated by ORM/DDL tools from DDL/schema [review]
- **SCOPE-003-04**: speckeeper only handles requirement definition and external SSOT consistency checks [review]

---

## SCOPE-004: Respect External SSOT

**Derived from**: record | **Area**: SCOPE

Treat API specs, DB definitions, IaC definitions as external SSOT, speckeeper only references and verifies

### Acceptance Criteria

- **SCOPE-004-01**: Do not directly generate or modify OpenAPI files [test]
- **SCOPE-004-02**: Do not directly generate or modify DDL/Prisma schemas [test]
- **SCOPE-004-03**: Do not directly generate or modify CloudFormation/Terraform [test]
- **SCOPE-004-04**: Principle is to fix speckeeper side when consistency check fails [review]

---

## TYPE-1: 要求の型は決めた人の記録の根拠と確認の状態を必須にする

**Derived from**: requirement | **Area**: TYPE

要求の型（機能要件・非機能要件・制約）は basis（根拠の一覧）と confirmation（unconfirmed・confirmed）を必須の欄に持ち、basis に kind が decision（決めた人の記録）の行が 1 件も無い要求を、不変条件 basisHasDecision で ssot-contracts validate の失敗にする。

### Acceptance Criteria

- **TYPE-1-01**: test/ssot/standard-contracts.test.ts の「the basis and the confirmation of a requirement」で、decision の行の無い basis・空の basis・record の行だけの basis を持つ要求が basisHasDecision の失敗になり、basis・confirmation の無い要求と列挙に無い confirmation が schema の失敗になり、decision の行を含む確認前の要求が成功する。 [test]

---

## TYPE-2: 設計は要求と別の型で、出どころと、出どころに応じた結び先を必須にする

**Derived from**: requirement | **Area**: TYPE

設計（speckeeper.design-item）は要求とは別の型で、derivedFrom（requirement・record・standard・implementation）・statement・appliesTo を必須の欄に持つ。derivedFrom が requirement の設計は satisfiesTargets に要求を 1 件以上持ち（不変条件 satisfiesWhenFromRequirement）、record の設計は basis に kind が record か decision の行を、standard の設計は kind が standard の行を持つ（不変条件 basisWhenFromRecordOrStandard）。

### Acceptance Criteria

- **TYPE-2-01**: test/ssot/standard-contracts.test.ts の「the shipped types of the trace」で、出どころごとの設計を持つ project が成功し、derivedFrom の無い設計・列挙に無い derivedFrom が schema の失敗に、satisfiesTargets の無い（または空の）requirement の設計が satisfiesWhenFromRequirement の失敗に、対応する basis の無い record・standard の設計が basisWhenFromRecordOrStandard の失敗になる。 [test]

---

## TYPE-3: 設計と細かい決めの関係は、参照先の型を固定する

**Derived from**: requirement | **Area**: TYPE

設計の satisfiesTargets は要求の系統（speckeeper.requirement を継承する型）の Instance だけを、細かい決め（speckeeper.decision）の refinesTargets は設計 1 件だけを参照先にとり、ほかの型の Instance・存在しない ID・2 件以上を指す関係を ssot-contracts validate の失敗にする。

### Acceptance Criteria

- **TYPE-3-01**: test/ssot/standard-contracts.test.ts の「the shipped types of the trace」で、用語・ユースケース・存在しない ID を満たす設計と、要求・細かい決め・説明を詳しくする細かい決めが relation の失敗に、2 件の設計を詳しくする細かい決めが schema の失敗になる。 [test]

---

## TYPE-4: 設計・細かい決めの依存の輪を失敗にする

**Derived from**: requirement | **Area**: TYPE

設計・細かい決め・説明の dependsOnTargets を推移的にたどって自分に戻る項目（自分自身への参照を含む）を、不変条件 dependsOnNoCycle で ssot-contracts validate の失敗にし、存在しない ID への依存を relation の失敗にする。

### Acceptance Criteria

- **TYPE-4-01**: test/ssot/standard-contracts.test.ts の「the shipped types of the trace」で、自分に依存する設計と、互いに依存する 2 件の設計が dependsOnNoCycle の失敗に、存在しない ID に依存する細かい決めが relation の失敗になる。 [test]

---

## TYPE-5: 要素どうしの関係は、種別が許すレベルと向きに従う

**Derived from**: requirement | **Area**: TYPE

要素（要求・ユースケース・用語ほか speckeeper.element を継承する型）どうしの関係（<種別>Targets）が、種別の許す対象のレベルと向きに従わない場合と、自分自身を指す場合を、不変条件 relationLevel で ssot-contracts validate の失敗にする。

### Acceptance Criteria

- **TYPE-5-01**: test/ssot/standard-contracts.test.ts の「the shipped Contracts stand alone」で、種別の許さないレベルの用語を includes で指す要求と、自分自身を uses で指す要求が relationLevel の失敗になる。 [test]

---

## TYPE-6: 要求どうしの関係を、種別ごとの欄で持って読む

**Derived from**: requirement | **Area**: TYPE

要素（要求を含む）は、ほかの要素との関係を種別（implements・satisfies・refines・verifies・verifiedBy・dependsOn・uses・includes・traces・relatedTo）ごとの <種別>Targets に書く。relationNotes（種別・対象・説明の注記）は、説明を添えたい関係にだけ書く任意の欄である。値の無い関係の欄は省けて、省いた場合と空の一覧の場合で、validate・check・impact が読む関係は同じになる。

### Acceptance Criteria

- **TYPE-6-01**: test/ssot/standard-contracts.test.ts の「the shipped Contracts stand alone」で、要求 FR-001 から要求 FR-002 への satisfies の関係を持つ project が成功する。 [test]
- **TYPE-6-02**: test/ssot/standard-contracts.test.ts の「a relation field with no value may be left out」で、値の無い関係の欄を省いた project と空の一覧で書いた project の validate の結果・check の ID と要求・impact の関係の図が一致し、書いた関係（存在しない ID への uses）は省いた場合も失敗になる。 [test]

---

## TYPE-7: 関係の 2 つの形の食い違いを失敗にする

**Derived from**: requirement | **Area**: TYPE

要素の relationNotes の行が、その種別の <種別>Targets に無い対象を指す場合と、知らない種別を持つ場合を、不変条件 relationNotesAgree で ssot-contracts validate の失敗にする。注記の無い関係は誤りにしない。

### Acceptance Criteria

- **TYPE-7-01**: test/ssot/standard-contracts.test.ts の「negative control: a note whose target is not in the <type>Targets of its type, and a note of an unknown type」で、Targets に無い対象を指す注記と知らない種別の注記が relationNotesAgree の失敗になり、「passes a relation written in <type>Targets only, without a note」で注記の無い関係が成功する。 [test]

---

## TYPE-8: 説明は、説明してよい種類の項目だけを説明の対象にとる

**Derived from**: requirement | **Area**: TYPE

説明（speckeeper.explanation）は text と describesTargets を持ち、要求・設計・細かい決め・外部の物・ユースケース・用語を説明の対象にとる。説明を説明する場合、存在しない ID を説明する場合（不変条件 describesKnownTargets）と、対象が無い場合（schema）を ssot-contracts validate の失敗にする。

### Acceptance Criteria

- **TYPE-8-01**: test/ssot/standard-contracts.test.ts の「the shipped types of the trace」と「an explanation describes every kind of item that it may name」で、要求・設計・細かい決め・外部の物・ユースケース・用語を説明する説明が成功し、説明を説明する説明と存在しない ID を説明する説明が describesKnownTargets の失敗に、対象の無い説明が schema の失敗になる。 [test]

---

## TYPE-9: 設計と細かい決めは、約束を実現する言語を必須にする

**Derived from**: requirement | **Area**: TYPE

設計と細かい決めは appliesTo.languages（約束を実現する言語・file・doc の 1 件以上の一覧）を必須の欄に持ち、appliesTo の無い項目、空の一覧、列挙に無い言語を ssot-contracts validate の失敗にする。言語ごとのカバレッジ（COVER-1）は、この一覧を母数にする。

### Acceptance Criteria

- **TYPE-9-01**: test/ssot/standard-contracts.test.ts の「the shipped types of the trace」で、appliesTo の無い設計、appliesTo.languages が空の設計、列挙に無い言語の設計、appliesTo の無い細かい決めが schema の失敗になり、file・doc・[ts, file] で実現する設計が成功する。 [test]

---

## TRACE-1: check は speckeeper の設定の ssot から SSOT の Instance を ID 付きで読む

**Derived from**: requirement | **Area**: TRACE

speckeeper check は、speckeeper の設定（speckeeper.config.yaml・TS・JS）に ssot の欄が在ると、ssot.config.yaml の binding の Instance を読み、各 Instance を ID・型・関係の欄とともに照合に使う。speckeeper.config.yaml と ssot.config.yaml だけ（モデルの定義なし）で動く。

### Acceptance Criteria

- **TRACE-1-01**: test/core/ssot-fragments-check.test.ts の「the well-formed project (only speckeeper.config.yaml)」で、speckeeper.config.yaml と ssot.config.yaml だけの project の check が失敗無しで終わり、SSOT の要求の状態（FR-002・FR-003 の ID）を要約に出す。 [test]

---

## TRACE-2: 2 件の項目が持つ ID を失敗にする

**Derived from**: requirement | **Area**: TRACE

ssot の欄が在る時、2 件の Instance（型が違っても）が同じ ID を持つ場合と、Instance の ID が受け入れ条件の ID と同じ場合に、check を失敗にし、その ID と、ID を持つ型と file を報告する。

### Acceptance Criteria

- **TRACE-2-01**: test/core/ssot-fragments-check.test.ts の「6. IDs that two items hold」で、型の違う 2 件の Instance の同じ ID と、受け入れ条件の ID を持つ Instance が、ID と型と file を挙げた失敗になる。 [test]

---

## TRACE-3: 断片の直前の行のコメントの @implements と @verifies を ID の一覧として読む

**Derived from**: requirement | **Area**: TRACE

ソースの断片の直前の行のコメント（`//`・`#`）に書いた `@implements <ID>…` と `@verifies <ID>…` を、空白かカンマで区切った ID の一覧として読み、断片と SSOT の項目の関係にする。一覧は次の注釈か文の終わりの句点で終わる。文書のコメントの中の文書の注釈（JSDoc の `@implements {型}` など）は注釈として読まない。

### Acceptance Criteria

- **TRACE-3-01**: test/core/fragments/index.test.ts の「the IDs of the fragments」で、断片の直前の行のコメントの ID が読まれ、文書のコメントとブロックのコメントの ID は別に返る。 [test]
- **TRACE-3-02**: test/core/ssot-annotations-settings.test.ts の「the list of an annotation」で、空白で並べた ID の全部が読まれ、次の注釈と文の終わりの句点で一覧が終わり、文書のコメントの中の文書の注釈は注釈として読まれない。 [test]

---

## TRACE-4: 読まれない形のコメントに書いた注釈を失敗にする

**Derived from**: requirement | **Area**: TRACE

文書のコメント（JSDoc・`///`・docstring・PHPDoc）とブロックのコメントに書いた `@implements`・`@verifies` は ID として読まず、行のコメントに書くよう、check を file と行を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-4-01**: test/core/ssot-fragments-check.test.ts の「fails for an annotation in a JSDoc comment, which is not read as the ID」で、JSDoc の中の注釈が file と行を挙げた失敗になる。 [test]

---

## TRACE-5: SSOT に無い ID を指す注釈を失敗にする

**Derived from**: requirement | **Area**: TRACE

断片の注釈と、file の頭のコメントの注釈が、SSOT の Instance と受け入れ条件のどれも持たない ID を指す場合に、check を失敗にし、その ID と file と行を、ID と場所ごとに 1 回報告する。

### Acceptance Criteria

- **TRACE-5-01**: test/core/ssot-fragments-check.test.ts の「2. IDs that the SSOT does not have, and IDs of a kind that the annotation may not name」で、知らない ID が file と行を挙げて 1 回だけ失敗になり、file の頭のコメントの知らない ID も失敗になる。 [test]
- **TRACE-5-02**: test/core/ssot-annotations-settings.test.ts の「the lists of the annotations」で、空白の後の知らない ID と、ID の後の ID の形の語が、知らない ID の失敗になる。 [test]

---

## TRACE-6: 試験の @verifies が、試験してよい種類でない項目を指すと失敗にする

**Derived from**: requirement | **Area**: TRACE

試験の断片の `@verifies` は設計・細かい決め・要求と、要求と設計の受け入れ条件を指せる。説明・外部の物など、ほかの種類の Instance を指す場合に、check を、その ID と種類と file と行を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-6-01**: test/core/ssot-fragments-check.test.ts の「2. IDs that the SSOT does not have, and IDs of a kind that the annotation may not name」で、設計・細かい決め・要求と両方の受け入れ条件を指す @verifies が成功し、説明と外部の物を指す @verifies が種類を挙げた失敗になる。 [test]

---

## TRACE-7: 注釈の一覧の、ID として読めない語を失敗にする

**Derived from**: requirement | **Area**: TRACE

注釈の一覧に ID として読めない語が在る場合に、check を、その語と file と行を挙げて失敗にする（断片の注釈と、file の頭のコメントの注釈の両方）。

### Acceptance Criteria

- **TRACE-7-01**: test/core/ssot-annotations-settings.test.ts の「fails for a word that is no ID, in a fragment and in the head of a whole file」で、断片の注釈と file の頭の注釈の ID でない語が、語と file と行を挙げた失敗になる。 [test]

---

## TRACE-8: 実装の断片のうち @implements の無い物を失敗にする

**Derived from**: requirement | **Area**: TRACE

ssot の fragments の sources の glob の file の、実装の断片（宣言・メソッド・文）のうち `@implements` の無い物を、check で、断片の種類と名前と file と行を挙げて失敗にし、要約の「設計に届かない物」に数える。

### Acceptance Criteria

- **TRACE-8-01**: test/core/ssot-fragments-check.test.ts の「fails for a declaration without @implements, and lists it as reaching no design item」で、@implements の無い宣言が file と行を挙げた失敗になり、reaching no design item の一覧に出る。 [test]

---

## TRACE-9: 試験の断片のうち @verifies の無い物を失敗にする

**Derived from**: requirement | **Area**: TRACE

ssot の fragments の tests と testSupport の glob の file の試験の断片（試験の関数・describe・it・test など）のうち `@verifies` の無い物を、check で、試験の名前と file と行を挙げて失敗にする。試験の単位が 1 つも無い試験の file は、言語に依らず、最初の断片より前の行のコメントに `@verifies` が在る時、file 全体を 1 つの試験（名前は file の path）とし、中の宣言をその試験の補助として同じ ID に結ぶ。`@verifies` の無いシェルの試験の file は、1 つの試験として失敗にする。試験の単位が在る file で、頭の `@verifies` が試験の直前に無い場合は、置く所の誤りとして file と行を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-9-01**: test/core/ssot-fragments-check.test.ts の「fails for a test without @verifies」と「fails for a Go test without @verifies」で、@verifies の無い TS と Go の試験が file と行を挙げた失敗になる。 [test]
- **TRACE-9-02**: test/core/ssot-fragments-check.test.ts の「a shell test file without test functions is one test」で、試験の関数の無いシェルの試験の file が頭の @verifies で 1 つの試験に数えられ、@verifies の無い場合に失敗になる。 [test]
- **TRACE-9-03**: test/core/ssot-fragments-check.test.ts の「a test file of any language without a test unit is one test, by the annotation at its head」の試験が成功する（ts・go・python・php・rust）。 [test]

---

## TRACE-10: 要求に届かない実装の断片・試験・生成物を失敗にし、理由を書いて緩めた時だけ数える

**Derived from**: requirement | **Area**: TRACE

実装の断片の `@implements` が指す設計（または細かい決めと、それが詳しくする設計）がどの要求も満たさない場合に、check を、断片の名前と file と行と、設計の derivedFrom を挙げて失敗にする。細かい決めが、在る設計に結ばれていない場合（refinesTargets が無いか、無い設計を指す）は、断片の名前と指す ID を挙げて失敗にする。files の file は、行の items と頭の `@implements` が指す物のどれも要求に届かない場合（外部の物・説明だけの場合を含む）に、file と items を挙げて失敗にする。同じく、試験は `@verifies` が指す物（受け入れ条件では、それを持つ項目）のどれも、testSupport の file の補助と generated の file は行の items のどれも要求に届かない場合に、試験は 1 件ずつ、testSupport と generated は file ごとに 1 件の失敗にする。自分のコードでない vendored と testData は、中の file と断片の 1 つずつには何も求めず、設定の行の items のどれも要求に届かない場合に、行ごとに 1 件の失敗にする。外部の物（speckeeper.external）は要求への関係を持たないので、その行には要求か設計の ID も並べる。ssot の requireRequirementTrace を書かない時も true の時も同じとする。`{ enforce: false, reason: <理由> }` を書いた時だけ、失敗にせずに数え、check の要約の最初の行に、要求への到達を失敗にしていない事と、届かない物の件数とその役ごとの内訳と、理由を毎回出す。理由が無いか空の場合と、単独の false は、設定の誤りにする。

### Acceptance Criteria

- **TRACE-10-01**: test/core/ssot-fragments-check.test.ts の「fails the fragments that reach no requirement with requireRequirementTrace」と「fails a design item derived from a standard that satisfies no requirement with requireRequirementTrace, and counts it by its origin」で、要求を満たさない設計に届く断片が失敗になる。 [test]
- **TRACE-10-02**: test/core/ssot-fragments-check.test.ts の「fails them by default, and only counts them with a reason, which the first line of the summary gives with their number」と「passes by default a project whose fragments all reach a requirement」「fails by default a fragment whose decision belongs to no design item that is there, and only counts it with a reason」「fails by default a file of files whose line names only items that reach no requirement, and only counts it with a reason」「fails by default a test, the helpers of testSupport and a generated file that reach no requirement, and only counts them with a reason」「fails by default each line of vendored and testData whose items reach no requirement, once for all its files, and only counts it with a reason」で、設定を書かない時に失敗になり、理由を書いて緩めた時に数えるだけになって、理由と件数が要約の最初の行に出る。 [test]
- **TRACE-10-03**: test/core/ssot-annotations-settings.test.ts の「takes requireRequirementTrace as true, or as not enforced with a reason」で、単独の false と、理由の無い・空の設定が誤りになる。 [test]

---

## TRACE-11: どの役の glob にも入らない、git で管理している file を失敗にする

**Derived from**: requirement | **Area**: TRACE

ssot の fragments の欄が在る時、git で管理している file のうち、ソースコード（断片の言語の file と、断片の言語でない言語の file。拡張子・file の名前と、拡張子の無い file の `#!` の行か実行の許可で決まる。FRAG-1）と、宣言の単位の無い種類の file（YAML・plist・Dockerfile・Containerfile・CI の workflow）で、fragments・files・generated・vendored・testSupport・testData のどの glob にも入らない物を、check で file を挙げて失敗にする。断片の言語でない言語の file には、それを決めた物（拡張子・file の名前・処理系の名前・実行の許可）と、files・vendored などの役に入れる事を示す。docs の glob に入る文書（断片の言語の file と、宣言の単位の無い種類の file を除く）は docs の検査が読むので、失敗にしない。ソースコードと分からない file は失敗にせず、要約に数える（TRACE-23）。SSOT 自身の file（Instance・ssot.config.yaml・speckeeper の設定・Contract と schema・generate の renderer）は対象から外す。

### Acceptance Criteria

- **TRACE-11-01**: test/core/ssot-fragments-check.test.ts の「fails for tracked files of a fragment language or without declarations outside every glob, and passes over others」「fails for a script outside every glob whose interpreter is of no fragment language, and says how to give it a role」「fails for code outside every glob whose extension or name is of a language that is not read, and passes over documents and values」「takes a document of docs of any kind that is not read as code, and fails for the same kind outside docs」で、glob の外のソースコードと宣言の単位の無い file が失敗になり、ほかの file は失敗にならない。 [test]
- **TRACE-11-02**: test/core/ssot-fragments-check.test.ts の「the files of the SSOT itself」で、contracts の folder の Contract と schema の file と generate の renderer の file が対象から外れ、それ以外の file と、どの binding も選ばない Instance の file は失敗になる。 [test]

---

## TRACE-12: 宣言の単位の無い file は、頭のコメントの @implements で結ぶ

**Derived from**: requirement | **Area**: TRACE

ssot の files の glob の file（宣言の単位の無い file）は file 全体を 1 つの断片とし、その glob の行の items の ID と、頭のコメント（plist では XML の宣言と文書型の後）の `@implements` が指す ID に結ぶ。断片の言語の file を files に入れた場合を check の失敗にする。

### Acceptance Criteria

- **TRACE-12-01**: test/core/ssot-fragments-check.test.ts の「fails for files on a file of a fragment language, and ties a whole file without @implements at its head to the items of its line」と「reads the head comments of a plist after its XML declaration」で、断片の言語の file が失敗になり、頭に @implements の無い file が行の items に結ばれ、plist の頭のコメントが読まれる。 [test]

---

## TRACE-13: 生成物として断片の検査から外す file は、生成物である事を確かめる

**Derived from**: requirement | **Area**: TRACE

ssot の generated の glob の file は、その行の items の ID に結んで断片の検査から外す。外すのは、頭の 10 行に `generated` と `do not edit` が同じ行に在る file（大文字・小文字を区別しない）、ssot.config.yaml の generate の出力、ssot-contracts compile-behaviors の registry が sha256 とともに挙げる file に限り、どれでもない file と、registry の sha256 と内容が合わない file を check の失敗にする。

### Acceptance Criteria

- **TRACE-13-01**: test/core/ssot-fragments-check.test.ts の「fails for a generated file without the mark that is no output of ssot-contracts」「takes an output of generate of ssot.config.yaml as generated」「takes a file that the registry of compile-behaviors lists with its sha256, and fails when the sha256 differs」で、印も出力でもない file と sha256 の合わない file が失敗になり、generate の出力と registry の file は生成物として受け付けられる。 [test]
- **TRACE-13-02**: test/core/fragments/index.test.ts の「the mark of a generated file」で、頭の 10 行の 1 行に generated と do not edit が在る file だけが生成物の印を持つと判定される。 [test]

---

## TRACE-14: 役の行の items が指す ID は SSOT の Instance に在る

**Derived from**: requirement | **Area**: TRACE

ssot の files・generated・vendored・testSupport・testData の各行は `{ files, items }` の形で、items に 1 件以上の ID を持つ。items の無い行と空の行、どの Instance も持たない ID を items に書いた行を、check で役と行の番号と ID を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-14-01**: test/core/ssot-fragments-check.test.ts の「fails for a line of %s without items, and for one whose items are empty」と「fails for a line of %s that names an ID that no Instance has」で、5 つの役の各行が失敗になる。 [test]

---

## TRACE-15: 実装の断片を、届く先ごとに、断片 1 つずつ file と行で一覧にする

**Derived from**: requirement | **Area**: TRACE

check の要約で、実装の断片を、要求に届く物（確認前の要求だけに届く物を別に数える）・要求を満たさない設計に届く物（設計の derivedFrom ごと）・設計に届かない物の 3 つに分けて数え、各群の断片を 1 つずつ `<file>:<行> <名前>` で一覧にする。1 つの file の 2 つの断片は別々に挙がる。

### Acceptance Criteria

- **TRACE-15-01**: test/core/ssot-fragments-check.test.ts の「passes, and counts the fragments by language and by trace and the requirements by state」で、src/a.ts の 3 つの断片（add・LIMIT・MODE）がそれぞれの届く先の群に別々の行で挙がる。 [test]
- **TRACE-15-02**: test/core/ssot-fragments-check.test.ts の「3. counts」で、record・implementation の設計で要求を満たす物に届く断片が要求に届く物に、確認前の要求だけに届く断片が別の数に、要求を満たさない requirement の設計に届く断片が要求に届かない物に数えられる。 [test]

---

## TRACE-16: 要求を、確認・根拠・設計の有無の状態ごとに数える

**Derived from**: requirement | **Area**: TRACE

check の要約で、要求を、確認前（unconfirmed）の物・kind が decision の根拠の無い物・設計に満たされる物・どの設計にも満たされない物に分けて数え、確認前・根拠の無い物・設計の無い物は ID を挙げる。別の行で、basis の欄が無い（空を含む）要求と、basis の kind が none だけの要求を、別の数にして ID を挙げる（前者は根拠を書いていない要求、後者は探して見つからなかった要求）。

### Acceptance Criteria

- **TRACE-16-01**: test/core/ssot-fragments-check.test.ts の「passes, and counts the fragments by language and by trace and the requirements by state」と「counts no requirement in a state when each is confirmed, decided and satisfied」で、Requirement states の行が状態ごとの数と ID を出す。 [test]
- **TRACE-16-02**: test/core/ssot-requirement-fields.test.ts の「counts apart the requirements without a basis and those whose basis is none, each with its ID」で、Requirement bases の行が 2 つの数と ID を別々に出す。 [test]

---

## TRACE-17: SSOT の照合の結果は、終了コードで成否を返す

**Derived from**: requirement | **Area**: TRACE

check の SSOT の照合（断片の一覧・カバレッジ・値・md）で error が 1 件でも在れば終了コードを 1 にし、無ければ 0 のままにする。照合は対話の入力を求めない。

### Acceptance Criteria

- **TRACE-17-01**: test/core/ssot-coverage.test.ts で、結果の名前が 2 つの断片に結ぶ project の check の終了コードが 1 になり、整った project の check（markers と results の両方）の終了コードが設定されない（0）。 [test]

---

## FRAG-1: file の言語を、拡張子と `#!` の行で決める

**Derived from**: requirement | **Area**: FRAG

ソースの file の言語（ts・go・rust・shell・python・php・swift・c）を拡張子で決める。拡張子の無い file だけは、1 行目の `#!` の行の処理系（`/usr/bin/env -S` の形を含む。名前の末尾の版の数字（`python3.12`・`node20`）は除く）で決める。断片の言語でないソースコード（ほかの言語・script・画面の部品・データの定義・雛形・見た目・build の規則）は、決まった拡張子（.rb・.java・.ps1・.vue・.sql・.tf・.hbs・.tpl・.css・.html など）・file の名前（Makefile など）・処理系（ruby・perl・ksh など）と、拡張子も `#!` の行も無い file の実行の許可（git の mode）で分かり、中を断片に読まず、file 1 つで数える。文書・値の file（.md・.json・.toml・.csv など）は、ソースコードと見なさない。拡張子の在る file の `#!` の行は読まない（雛形（.sh.hbs など）や文書は、書く file や例の `#!` の行で始まる事が在る）。Rust の属性（`#![…]`）は `#!` の行と見なさない。

### Acceptance Criteria

- **FRAG-1-01**: test/core/fragments/index.test.ts の「the scanners of the languages」と「the language of a file」の試験が成功する。 [test]

---

## FRAG-2: ソースを宣言・メソッド・文・試験の断片に分け、直前のコメントを断片に付ける

**Derived from**: requirement | **Area**: FRAG

ソースの file を、一番外の宣言（declaration）・型の中のメソッド（method）・一番外の、読み込んだ時に動く文の連続（statement。空行かコメントで区切る）・試験の単位（test）の断片に分け、各断片に開始と終了の行と名前を付ける。import・再 export・package の宣言は断片にしない。断片の直前のコメント（空行で途切れる。属性・デコレータを挟んでよい）を、その断片のコメントとして付ける。試験の file では、試験の単位を test とし、ほかの断片も返す（試験の補助。TRACE-18）。

### Acceptance Criteria

- **FRAG-2-01**: test/core/fragments/common.test.ts の試験が成功する（直前のコメントの集め方と、属性と宣言の間のコメント・行末のコメントの扱いが全部の言語で同じになる）。 [test]

---

## FRAG-3: TypeScript と JavaScript の断片を、TypeScript の compiler API で読む

**Derived from**: requirement | **Area**: FRAG

ts の file（.ts・.tsx・.mts・.cts・.js・.jsx・.mjs・.cjs）を TypeScript の compiler API で読み、一番外の文とクラスのメンバーを断片にする。読み込むだけで動く import は statement に数える。試験の file では一番外の describe・it・test（.each・.skip・.only などの連鎖を含む）の呼び出しを、最初の引数の文字列を名前とする test にする。typescript が無い時と、入っている typescript に読み取りに要る API が無い時（7 系など。版の番号でなく API の有無で決める）は、見つかった版と、5 系か 6 系が要る事を挙げる誤りにする。入っている typescript が読めない構文の在る file は、断片を 1 つも数えず、最初の 1 件を、版と file と行を挙げて失敗にする（JavaScript の file と拡張子の無い script では、TypeScript だけの構文と、TypeScript が拒むが断片の切れ目を読み違えない書き方〔8 進数・`\033`・`089`・引数の decorator など〕は、失敗にせず読む）。試験の file で、describe・it・test でない一番外の呼び出しの文も、直前の行のコメントに `@verifies` が在る時は test にする（別の file の関数が試験を持つ形）。名前は、最初の引数が文字列ならその文字列、無ければ呼ぶ関数の名前（名前の無い関数は `<call>`）とする。`@verifies` の無い呼び出しは、試験の補助のままとする。`.each`・`.for` の付いた試験は、題名の中の値の差し込み（`%s` などの書式と `$name`・`$a.b`・`$#`）の前後の文字を、名前と別に持つ。最初の引数が文字列でない試験（変数・値を差し込むテンプレート）は、題名が分からない印を持つ。

### Acceptance Criteria

- **FRAG-3-01**: test/core/fragments/ts.test.ts の試験が成功する。 [test]
- **FRAG-3-02**: test/core/fragments/index.test.ts の「the calls of shared tests in a TypeScript test file」の試験が成功する（`@verifies` の無い呼び出し・空行を挟んだ注釈・文書のコメントの注釈・呼び出しでない文・試験でない file は test にならない）。 [test]
- **FRAG-3-03**: test/core/fragments/ts.test.ts の「tells how the titles of the results of a test differ from its name」で始まる試験が成功する。 [test]
- **FRAG-3-04**: test/core/ssot-fragments-check.test.ts の「a file with syntax that the installed TypeScript cannot read」の試験が成功する。 [test]

---

## FRAG-4: Go の断片を読む

**Derived from**: requirement | **Area**: FRAG

Go の file の一番外の func（レシーバ付きは `Type.Method` の名前）・type・var・const（組は 1 断片）を declaration にし、`import _` を含む import を statement にする。文字列・rune・raw 文字列・コメントの中の語と括弧に惑わされない。`_test.go` では TestX・BenchmarkX・FuzzX・ExampleX だけを test にする。

### Acceptance Criteria

- **FRAG-4-01**: test/core/fragments/go.test.ts の試験が成功する。 [test]

---

## FRAG-5: Rust の断片を読む

**Derived from**: requirement | **Area**: FRAG

Rust の file の一番外の fn・struct・enum・union・trait・impl・const・static・type・macro_rules! を declaration に、impl と trait の中の fn を method（`Type.method`）にし、中身のある mod の中の項目を `x::item` の名前で一番外と同じに数える。use・extern crate・`mod x;` は断片にしない。`#[test]`（`…::test` を含む）の付いた fn は file の場所に依らず test にし、`#[cfg(test)]` の中の試験でない項目は返さない。

### Acceptance Criteria

- **FRAG-5-01**: test/core/fragments/rust.test.ts の試験が成功する。 [test]

---

## FRAG-6: シェルの断片を読む

**Derived from**: requirement | **Area**: FRAG

シェルの file を bash の文法で読み、一番外の関数の定義（`name() {`・`function name`）を declaration に、ほかの一番外の文を statement にする。ヒアドキュメント・引用符・`$( … )`・case・if などの入れ子を正しく飛ばす。試験の file では bats の `@test` の塊を、bats でない file では一番外の `test_*` の関数を test にする。

### Acceptance Criteria

- **FRAG-6-01**: test/core/fragments/shell.test.ts の試験が成功する。 [test]

---

## FRAG-7: Python の断片を読む

**Derived from**: requirement | **Area**: FRAG

Python の file の一番外の def・async def・class（デコレータを含む）と代入（左辺を名前とする）を declaration に、class の中の def を method にし、`if __name__ == '__main__':` などを statement にする。import は断片にしない。三重引用符の文字列を正しく飛ばす。試験の file では一番外の `def test_*` と `class Test*` の中の `def test_*`（`Class.method`）を test にする。

### Acceptance Criteria

- **FRAG-7-01**: test/core/fragments/python.test.ts の試験が成功する。 [test]

---

## FRAG-8: PHP の断片を読む

**Derived from**: requirement | **Area**: FRAG

PHP の file の一番外の function・class・interface・trait・enum・const を declaration に、メソッドを method にする。`<?php`・namespace・use・declare・require/include の系統は断片にしない。ヒアドキュメント・nowdoc を飛ばす。試験の file では TestCase を継承するクラスの、名前が test で始まるか `#[Test]` の属性を持つメソッドを test にする。

### Acceptance Criteria

- **FRAG-8-01**: test/core/fragments/php.test.ts の試験が成功する。 [test]

---

## FRAG-9: Swift の断片を読む

**Derived from**: requirement | **Area**: FRAG

Swift の file の一番外の func・class・struct・enum・protocol・extension・actor・let・var・typealias を declaration に、型と extension の中の func・init・subscript を method にする。試験の file では XCTestCase を継承するクラスの `func test*` と、`@Test` の付いた関数を test にする。

### Acceptance Criteria

- **FRAG-9-01**: test/core/fragments/swift.test.ts の試験が成功する。 [test]

---

## FRAG-10: C の断片を読む

**Derived from**: requirement | **Area**: FRAG

C の file（.c・.h）の一番外の関数の定義と宣言・struct・union・enum・typedef・大域の変数・`#define` のマクロを declaration にし、`#if`・`#ifdef` の中の項目を外と同じに数える。`#include`・`#pragma`・include の防ぎは断片にしない。試験の file では一番外の、名前が `test_` で始まる関数を test にする。

### Acceptance Criteria

- **FRAG-10-01**: test/core/fragments/c.test.ts の試験が成功する。 [test]

---

## FINGERPRINT-1: 断片のフィンガープリントは、コメントと空白を除いた字句の列の hash とする

**Derived from**: requirement | **Area**: FINGERPRINT

断片の中身の同一は、その断片の字句（token）の列の sha256 で表す。字句は各言語の読み取り（FRAG-3〜FRAG-10）が渡し、hash の計算は src/core/fragments/common.ts の 1 か所で行う。コメント（`@implements`・`@verifies` の行を含む。次の段の物を除く）と、字句の間の空白と、意味の無い改行は列に入れない。文字列・雛形の文字列・ヒアドキュメント・正規表現・PHP の `?>` の外・JSX の文は、中の空白を含めて 1 つの字句とする。改行の符号（CRLF と LF）の違いは、取り出しの設定で替わるため、どこでも区別しない（読み取りの前に 1 つにそろえるので、断片の区切りにも効かない）。空白でだけ見分けられる別の字句の並び（`a+ ++b` と `a++ +b` など）は、別の列にする。

道具が動きを変えるコメントは、字句として列に入れる。Go の `//go:…`・`//export …`・`// +build …` と、試験の file の文書コメントにある PHPUnit の注釈（`@dataProvider`・`@depends`・`@requires`・`@test`・`@before` など、PHPUnit 11 までに在った、試験の選び方と動きを決める物）を、次に来る断片の字句とする。

意味を持つ配置は、字句でない印として列に入れる。
- Go・TypeScript・shell・Python: 文の終わり。`;` と、文を終える改行は、同じ印とする（Go は自動の `;` の規則、TypeScript は構文木の文と型の部材の終わり、shell は読み取りがコマンドの終わりと判定した改行、Python は論理行の終わり）。TypeScript の型の部材の区切りの `,` も同じ印とし、`}` の前の終わりは入れない。shell の `;;` の前の終わりと、`case` の型の前の `(` も入れない。
- Python: 字下げの段の増減と、クラスの中のメソッドの在る場所（欄とメソッドの順）。字下げの幅は区別しない。
- C: 前処理の行の終わりと、引数の在るマクロの定義の始まり（`F(` と `F (` の別）。
- Swift: 演算子が前置・後置・中置のどれか（空白で決まる）と、行の頭の `(`・`[` が前の式に続かない事。`;` は改行と同じとし、字句にしない。`#if` などの行は 1 つの字句とする。
- Rust・PHP: 無い。PHP の予約語は、大文字と小文字を区別しない。

次の形は、分かっている限界である。
- 書き方だけの変更で値が変わる: 末尾の `,` の有無、文字列の引用符の種類、Python の docstring と f-string の `{…}` の中の空白、`if a: b` と 2 行の別、行をまたぐ JSX の文の字下げ、shell の `$(( ))` と逆引用符の中の空白、Swift の `>>` と `> >`。
- 中身の変更で値が変わらない: 道具が読むほかのコメント（TypeScript の `@jsx`・`webpackChunkName`、Python の符号の宣言、lint の指示）、マクロが字句の間の空白を文字列にする場合（C の `#x`、Rust の `stringify!`）、文字列の中の CRLF と LF。

フィンガープリントは、読む時に計算する。review の文脈 ssot-trace の記録の hash（REVIEW-1215）は、判定する者に渡した本文の同一を表す別の値で、これを使わない。

### Acceptance Criteria

- **FINGERPRINT-1-01**: test/core/fragments/fingerprint.test.ts の、言語ごと（8 言語）の「is the same after a change of %s only」（配置・コメント・改行の符号）の試験が成功する。 [test]
- **FINGERPRINT-1-02**: test/core/fragments/fingerprint.test.ts の、言語ごと（8 言語）の「is another after a change of %s」「tells %j from %j」「is another after a change of any one token, taken at random」の試験が成功する（1 字句・文字列の中の空白・意味を持つ改行と字下げの変更で値が変わる）。 [test]
- **FINGERPRINT-1-03**: test/core/fragments/fingerprint.test.ts の「takes as the same code」「tells apart」「reads the same fragments with the same values from CRLF」と、道具が読まないコメントが値を変えない事を見る試験が成功する。 [test]

---

## FINGERPRINT-2: 断片の中の別の断片は、外側の断片のフィンガープリントに入れない

**Derived from**: requirement | **Area**: FINGERPRINT

クラス・impl などの断片のフィンガープリントは、中のメソッドなど、それ自身が断片である部分の字句を除いて計算する。中の断片は自分のフィンガープリントを持つので、メソッドだけの変更ではメソッドの値だけが、フィールドだけの変更ではクラスの値だけが変わる。試験の単位が無く file 全体が 1 つの試験になる試験の file（TRACE-9）の値は、宣言（試験の補助）を除いた、文と import の字句から計算する。

### Acceptance Criteria

- **FINGERPRINT-2-01**: test/core/fragments/fingerprint.test.ts の「the fingerprint of a fragment that holds others」（ts・python・php・swift・rust）と「the fingerprint of a test file without a test」の試験が成功する。 [test]

---

## FINGERPRINT-3: 正規の JSON と hash の計算は 1 か所に置き、review の記録とフィンガープリントが共に使う

**Derived from**: requirement | **Area**: FINGERPRINT

値を、対応の鍵を全部の段で並べ替えた JSON にする canonicalJson と、文字列の sha256 は src/utils/canonical.ts の 1 か所に置き、review の packet と記録（REVIEW-1202・REVIEW-1208）、断片のフィンガープリント（FINGERPRINT-1）、項目のフィンガープリント（FINGERPRINT-5）が共に使う。公開版 0.21.1 の review の記録の hash は変えない。

### Acceptance Criteria

- **FINGERPRINT-3-01**: test/utils/canonical.test.ts の試験が成功する（同じ値は鍵の順に依らず同じ文字列になり、値・型・一覧の順が違えば違う文字列になり、sha256 が既知の値と一致する）。 [test]

---

## FINGERPRINT-4: 断片に分けて読まない file のフィンガープリントは、file の全文の hash とする

**Derived from**: requirement | **Area**: FINGERPRINT

files の file（YAML・SQL・雛形・Dockerfile など）は中を読まず、何がコメントで、どの空白に意味が無いかを決められないため、全文の sha256 とする。取り除くのは改行の符号の違いだけとし、コメント・空白・末尾の改行の変更でも値が変わる。

### Acceptance Criteria

- **FINGERPRINT-4-01**: test/core/fragments/fingerprint.test.ts の「the fingerprint of a file that is not read fragment by fragment」の試験が成功する。 [test]

---

## FINGERPRINT-5: 要求・設計・細かい決めは、約束の欄の単位ごとにフィンガープリントを持つ

**Derived from**: requirement | **Area**: FINGERPRINT

項目の単位は、文（要求は name と description、設計と細かい決めは statement）、受け入れ条件の 1 件ずつ、values、appliesTo とし、単位ごとに、値の正規の JSON の sha256 を計算する。欄の無い単位と空の values は値を持たない。title・rationale・notes・basis・confirmation・priority と関係の欄、受け入れ条件の evidence（確かめた後に書く記録）は、約束でないため入れない。受け入れ条件のほかの欄は、後から足す欄も含めて入れる。YAML の書き方（引用符・鍵の順・折り返し・コメント・block の書き方で付く末尾の改行）と、順に意味の無い一覧（languages・dialects・values）の順では変わらない。

### Acceptance Criteria

- **FINGERPRINT-5-01**: test/core/ssot-fingerprints.test.ts の試験が成功する（書き方だけの変更で全部の単位が同じ値になり、約束の 1 か所の変更でその単位だけが変わる）。 [test]

---

## FINGERPRINT-6: 断片が使う import を、名前で断片に結ぶ

**Derived from**: requirement | **Area**: FINGERPRINT

import は、どの断片の字句にも入らない。断片の字句が、import が結ぶ名前を持つ時、その名前と、それが指す物（module とその中の名前）を、断片の import とする。名前は、ts・go・python・rust・php の読み取りが、言語の import の全部の形（別名・一覧・入れ子）から取る。

file の全体に掛かる行（`#!` の行、Go の `//go:build` と `// +build`）は、その file の全部の断片の import と同じに扱う。cgo の `import "C"` は、直前のコメントの C のコードを、指す物に含める。

名前で結べない物は、断片の値では変更が分からない所として、file ごとに数える。`import *`・Rust の trait のように名前がコードに現れない import、package と namespace の宣言、別の file の再 export、C の #include と断片の外の前処理の行、Swift の import、Rust の mod の括弧が、これに当たる。

### Acceptance Criteria

- **FINGERPRINT-6-01**: test/core/fragments/imports.test.ts の「are those whose names it holds, and the rest is counted」（8 言語）で、断片ごとの import の一覧が、名前と指す物の両方で一致する。 [test]
- **FINGERPRINT-6-02**: 同じ試験で、名前で結べない import と断片の外のコードの所の数が、手で数えた数と一致し、「are none that is not seen in a file whose code is all in fragments and in imports that they use」で 0 になる。「give the lines that are of the whole file to every fragment」の試験が成功する。 [test]

---

## VERIFY-1: 検証の記録は、要求ごとに 1 つの file に、約束・コード・試験・import の値を持つ

**Derived from**: requirement | **Area**: VERIFY

記録は、`<review の置き場>/verification/<要求の ID>.yaml` に、要求 1 件ごとに 1 file で書く。値の単位は、要求と、それに届く設計・細かい決めの約束の単位（FINGERPRINT-5）、それらを名指す断片（files の file を含む）、試験とその補助の断片、それらの断片の file の頭（使う import と、file の全体に掛かる行。FINGERPRINT-6。file ごとに 1 つ）とする。断片の単位の名前には、その要求に届く項目の ID を入れ、名指す項目が替わった事も分かるようにする。行の番号は入れない。

書き出しは review の記録と同じ 1 か所（formatRecord）で、決まった並びで行う。道具の版と時刻も書くが、古さの判定には使わない。

### Acceptance Criteria

- **VERIFY-1-01**: test/review/verification.test.ts の「holds the promises, the blocks, the tests with their helpers, and the imports of a requirement and of what reaches it」の試験が成功する。 [test]

---

## VERIFY-2: 検証の状態は、記録と今の中身と、照らした署名から 1 か所で決める

**Derived from**: requirement | **Area**: VERIFY

要求の状態は、次の順で最初に当たる物とする。記録が無い（missing）、記録が手で直されている（damaged）、記録の時から何かが替わった（stale）、作成者の署名が照らせていない（unsigned）、作成者のどの鍵とも違う鍵の監査の署名・成功した試験・根拠のどれかが無い（unverified）、どれでもない（verified）。署名は、照合の済んだ物（ROLE-4）だけを受け取る。

古い時は、替わった物を、種類（約束・コード・試験・file の頭）と、替わった・増えた・消えたの別と、名前と場所で挙げる。約束が替わった時は、その項目に結ばれた断片と試験も挙げる。どれか 1 つの断片だけが替わった時は、その断片だけを挙げる。

### Acceptance Criteria

- **VERIFY-2-01**: test/review/verification.test.ts の「fails for the requirement whose record is another after a change of %s, and names it」「takes a record as current after a change of %s」「tells the state by the roles that are signed, and is verified with both, passed tests and a basis only」の試験が成功する。 [test]

---

## VERIFY-3: 手で直した記録は失敗にする

**Derived from**: requirement | **Area**: VERIFY

記録は speckeeper が書いた形のままでなければならない。読んだ記録を書き直した結果が file と違う場合（並び・配置・コメント）、署名のほかの欄の全部が、その要約（digest）と合わない場合、別の要求の記録である場合、記録の形でない場合を、手で直した記録とする。改行の符号の違いは、取り出しの設定で替わるため、区別しない。

要約が見つけるのは誤りだけで、誰が記録を作ったかは示さない。それは署名（VERIFY-6）が示す。

### Acceptance Criteria

- **VERIFY-3-01**: test/review/verification.test.ts の「fails for a record that was changed by hand」で始まる試験が成功する。 [test]

---

## VERIFY-4: check は、ssot.verification を書いた時だけ、全部の要求の記録を照らす

**Derived from**: requirement | **Area**: VERIFY

設定に `ssot.verification` が在る時、check は毎回、全部の要求について、記録と今の中身を照らす。missing・damaged・stale の要求を、どの段（VERIFY-9）でも、1 件に 1 つの失敗（VERIFY-001〜VERIFY-003）にする。stale の文には、要求・設計・コード（試験を含む）のどの側が替わったかを書く。照らすコードが 1 つも無い場合は、失敗（VERIFY-005）にする。要約に状態ごとの件数と、記録では変更が分からない所の数を出し、`--format json` にも要求ごとの状態を出す。

署名を照らす機能が入るまでは、記録に署名が書かれていても unsigned とし、検証済みに数えない。記録の file は speckeeper が書く物なので、断片の一覧の検査で、役の設定に入れる事を求めない。review の rebaseline・prune と、lint の review の検査は、この記録を扱わない。

### Acceptance Criteria

- **VERIFY-4-01**: test/review/verification.test.ts の「fails for a requirement without a record, and for one without a signature, and passes neither as verified」「is left alone by rebaseline, by prune and by lint」「fails without code to record, and says nothing without the setting」の試験が成功する。 [test]
- **VERIFY-4-02**: test/review/verification.test.ts の「gives the state of each requirement in the JSON, in the form of the contract」の試験が成功する。 [test]

---

## VERIFY-5: 記録の置き場は、project の外の絶対の path でもよい

**Derived from**: requirement | **Area**: VERIFY

review.dir は、project の根からの相対の path か、絶対の path とする。絶対の path は project の外でもよく、review の記録と検証の記録の両方をそこに書き、そこから読む。

### Acceptance Criteria

- **VERIFY-5-01**: test/review/verification.test.ts の「reads the records in a folder outside the project, by an absolute path」の試験が成功する。 [test]

---

## VERIFY-6: 署名の欄の形と、署名の対象の文字列を決める

**Derived from**: requirement | **Area**: VERIFY

記録の signatures は、役割（author: 作成、audit: 監査、change: 要求の変更の承認）・その役割の ID（roleId。speckeeper.role の Instance の ID で、省ける）・鍵の指紋・署名（ssh-keygen の armor）の一覧とする。名前は書かない。

署名の対象は、役割（role）と、書いた時はその ID（roleId）と、署名の欄だけを除いた記録の全部（record）を並べた正規の JSON とする。欄を選んで並べないので、記録に欄を足しても、対象から漏れない。検査の ID・要求の ID・単位の値・書き換えの理由と根拠（VERIFY-7）の全部と、役割が入るので、署名を別の要求や別の役割に使い回せず、理由だけを替えても合わなくなる。記録の file だけから決まり、取り出している commit に依らないので、rebase と merge の後も有効である。署名を付ける機能と照らす機能は、この設計に含まない。

### Acceptance Criteria

- **VERIFY-6-01**: test/review/verification.test.ts の「gives a signature one text to be over, of the role and the whole record but its signatures」「writes the signatures in one order, and takes no name for a key」の試験が成功する。 [test]

---

## VERIFY-7: 要求の変更と削除は、理由と、コードの外の根拠を記録に書くまで失敗にする

**Derived from**: requirement | **Area**: VERIFY

記録の時から、要求その物の約束の単位（文、受け入れ条件など）が替わった・増えた・消えた要求を CHANGE-001、記録が在って SSOT に無い要求を CHANGE-002 の失敗にする。どちらも、理由と根拠が記録に入るまで続く。設計と細かい決めだけの変更は、設計の側の変更として分け、理由を求めない。要求が弱くなったかは判定しない。

理由と根拠は、記録の changes に、古い順に足す。1 件は rebaseline の記録と同じ欄（from・to・changedInputs・reason・at・gitHead・gitDirty）に、替わった側（side）と根拠（basis）を加えた形とする。根拠は要求の basis と同じ形で、kind の none は受けない。根拠の全部が、project のコード・試験・生成した file の path である時は受けない。要求を消した記録は、to を null とし、値を持たない。

要約と JSON に、監査で先に読む要求の一覧を、コードも替わった物・要求だけが替わった物・消えた物に分けて出す。監査の署名を照らす機能が入るまでは、理由を記録した後も一覧に残す。

記録の file を消して作り直すと、変えた理由は求められない。署名は付け直しになり、確かめる人が、差と版の管理の履歴で見る。

### Acceptance Criteria

- **VERIFY-7-01**: test/review/verification-packets.test.ts の「asks for the reason and a basis of a requirement that was made weaker, whether its code changed or not」「asks for no reason of a change of the design, and tells it from the requirement」「fails for a criterion that is gone」の試験が成功する。 [test]
- **VERIFY-7-02**: test/review/verification-packets.test.ts の「fails for a requirement that is gone, until the reason and the basis of its removal are recorded」の試験が成功する。 [test]

---

## VERIFY-8: 検証の記録は、review の --emit で出した物への答えから作る

**Derived from**: requirement | **Area**: VERIFY

ssot.verification の在る project では、`review --emit` が、記録の無い要求・記録の時から何かが替わった要求・消えた要求について、検査 verification の packet を書く。`--force` は記録の新しい要求も、`--target` と `--check` は選んだ物だけを書く。packet は、要求とそれに届く項目・コード・試験の本文と、替わった物と、答えの形を持つ。

答えは packetHash と、要求が替わった時の理由と根拠（VERIFY-7）だけを持つ。`review ingest` は、今の中身の hash が packetHash と同じ時だけ、今の中身から記録を作り、その記録に作成者が署名する文字列（VERIFY-6）を、答えの横の file に書く。packet の後に替わった物・手で直された記録・知らない欄の在る答えは受けない。記録は署名を持たないので、作った件数と、check が失敗にする事を知らせる。

この検査を LLM は判定しない。`--emit` と `--show-packet` の外の review・rebaseline・prune・lint は扱わない。ID の verification は、ssot.verification の在る時だけ、どの段でも予約し、同じ ID の検査の宣言を設定の誤りにする。review の設定は要らない。

### Acceptance Criteria

- **VERIFY-8-01**: test/review/verification-packets.test.ts の「writes a packet for each requirement without a current record, with the text of the signature, and for no other」と「refuses an answer」で始まる試験が成功する。 [test]
- **VERIFY-8-02**: test/review/verification-packets.test.ts の「judges no requirement, and leaves the records and the requirements alone in every other form of review」「takes the ID of its check with the setting only」「refuses a check of the same ID with the setting, in %s」の試験が成功する。 [test]

---

## VERIFY-9: 記録に求める署名は、使う側が選んだ段で決める

**Derived from**: requirement | **Area**: VERIFY

ssot.verification の値は、次の 3 つの段の名前とする。後の段は、前の段の全部を求める。ほかの値（true・false を含む）は、3 つの名前を挙げて設定の誤りにする。

- recorded: 記録と今の中身を照らすだけで、署名を求めない。
- signed: 作成者の照合済みの署名を求める。無い記録を失敗（VERIFY-004）にする。
- audited: 作成者のどの鍵とも違う鍵の、照合済みの監査の署名も求める。監査の署名が無い記録と、作成者の鍵だけで監査した記録を失敗（VERIFY-006）にする。

署名の無い記録を失敗にする事（FR-022-02）は、signed と audited の段で満たす。recorded を選んだ事が見えるように、要約の先頭の行に、段の名前・求める署名・作成者の署名の無い記録の件数を、どの段でも出す。JSON にも、段の名前と件数を出す。未署名の記録は、どの段でも検証済みに数えない。

1 つの欠けは、1 つの失敗にする。署名をする役割（ROLE-3）が在る project では、欠けた署名は SIGNER-002 が、兼ねてはいけない 2 つの役割を 1 つの鍵が持つ事は SIGNER-001 が挙げ、VERIFY-004 と VERIFY-006 では重ねて挙げない。署名を照らす機能が入るまでは、signed と audited は、記録の在る要求の全部で失敗になる。

### Acceptance Criteria

- **VERIFY-9-01**: test/review/verification-levels.test.ts の「asks a record %s for what the level names」「compares the records with what is there at every level」「compares the roles with the signatures at the levels that ask for them, with one failure for one lack」の試験が成功する。 [test]
- **VERIFY-9-02**: test/review/verification-levels.test.ts の「says before the other counts which signatures the level asks for and how many records have none, and calls no unsigned record verified」「refuses the value %s, and names the levels」の試験が成功する。 [test]

---

## COVER-1: 設計と細かい決めは、掛かる言語ごとに実装の断片と試験を持つ

**Derived from**: requirement | **Area**: COVER

ssot の coverage の欄が在る時、各設計と各細かい決めについて、appliesTo の言語ごとに実装が在るかを数える（断片の言語では、その ID を `@implements` で指す断片。file では files の file、doc では docs の md）。断片の言語では、その ID かその受け入れ条件を `@verifies` で指す試験も求める（試験以外で確かめる項目には求めない。COVER-11）。欠けた言語を、check で項目の ID と言語と欠けた物を挙げて失敗にする。細かい決めの実装は、それが詳しくする設計の実装に数えない。試験の file の補助は、実装に数えない。

### Acceptance Criteria

- **COVER-1-01**: test/core/ssot-coverage.test.ts の「fails a design item without an implementation in one language; the implementation of its decision does not count for it」と「fails a decision without an implementation」で、実装の無い言語の設計と、実装の無い細かい決めが失敗になる。 [test]

---

## COVER-2: 要求は、それを満たす設計を通して、言語ごとに実装と試験を持つ

**Derived from**: requirement | **Area**: COVER

ssot の coverage の欄が在る時、各要求は、それを満たす derivedFrom が requirement の設計（とそれを詳しくする細かい決め）の言語ごとに、それらの実装の断片と、要求またはそれらを指す試験を持つ。要求を満たす設計が無い要求と、欠けた言語の在る要求を、check で要求の ID を挙げて失敗にする。

### Acceptance Criteria

- **COVER-2-01**: test/core/ssot-coverage.test.ts の「fails a requirement that no design item satisfies, and an acceptance criterion without a test」と「negative control: fails a design item and its requirement whose go test names neither them nor their criteria」で、設計に満たされない要求と、試験の無い言語の要求が失敗になる。 [test]

---

## COVER-3: 試験で確かめる受け入れ条件は、試験を持つ

**Derived from**: requirement | **Area**: COVER

ssot の coverage の欄が在る時、要求と設計の受け入れ条件のうち verificationMethod が test の物は、その ID を `@verifies` で指す試験（results の形では、結果が全部成功した試験）を持つ。受け入れ条件の試験は、その項目の試験にも数える。受け入れ条件を指す試験が、受け入れ条件の掛かる言語の全部を覆わない場合と、試験の無い受け入れ条件を、coverage の criteria が error（既定）の時に check の失敗にする（COVER-10）。

### Acceptance Criteria

- **COVER-3-01**: test/core/ssot-coverage.test.ts の「5. the acceptance criteria by language and the language of a test」で、5 言語の受け入れ条件が 3 言語と 2 言語の試験で満たされ、1 言語の試験の失敗と 1 言語の試験の欠けで満たされない。 [test]

---

## COVER-4: results の形では、結果が全部成功した試験だけを数える

**Derived from**: requirement | **Area**: COVER

coverage の mode が results の時、試験は、results の結果の file の中に結ばれた結果が 1 件以上在り、全部が成功した時だけ数える。失敗した結果・失敗した子の試験・skip だけの結果・結果の無い試験は数えず、results の結果の file が無い場合と、知らない mode を check の失敗にする。

### Acceptance Criteria

- **COVER-4-01**: test/core/ssot-coverage.test.ts の「fails a test whose result failed, and a test whose subtest failed」「fails a test that was only skipped, and a test without results」「fails the mode results without a result file」「fails a mode that is not known」で、各場合が失敗になる。 [test]

---

## COVER-5: 試験の結果を、試験の断片に結ぶ

**Derived from**: requirement | **Area**: COVER

results の結果の file（vitest・jest の JSON、JUnit XML、go test -json）の各結果を、file（無ければ、JUnit XML の testsuite の名前が classname と同じで TypeScript・シェルの file の時、entry の tests の glob の試験の file のうち、その path の file か、その path で終わる file。それも無ければ entry の tests の glob の file）と、一番外の試験の名前（入れ子の suite の名前・子の試験の名前を含む）・Go の package・Rust の module のパス・Python の module で、試験の断片に結ぶ。1 つの名前が 2 つの断片に結ぶ場合を check の失敗にする。結ばれない結果は数え、その中に失敗の結果が 1 件でも在れば、落ちた試験の在る結果を成功と言わないために、check を失敗にする（`@verifies` の無いループの中の試験、fragments の対象の外の試験、試験の外の失敗を含む）。結果の file ごとに 1 件の失敗にまとめ、件数と、題名（一番外の題名ごとに 1 つ、10 件まで）と、結果が示す試験の file か package と、失敗の文の 1 行目（在れば）と、その結果の試験かもしれない候補を挙げる。結ばれない skip の結果は、その結果の file（無ければ、照らす対象の file）に候補が在る時だけ、結果の題名と候補の行を挙げて check の失敗にする（結果の一番外の題名ごとに 1 回）。候補は、`@verifies` が在って、題名が文字列でなく、自分の結果が 1 件も結ばれていない試験と、`@verifies` が在って試験の呼び出しを中に持つ一番外の文（ループ・if・const）と、`@verifies` の在る await の呼び出しとする。結果が file を示さない時は、その試験の file の結果がほかの結果の file に在っても、候補の試験が通った事を示さないので候補に残し、entry に tests が無ければ、results の `{ file, tests }` に書く事を文に添える。go test -json の結果は試験の関数の名前を示すので、候補を持たない。同じ file について、共有の試験の呼び出しか題名が値だけの `.each` の「決まらない」失敗を挙げた時は、skip を重ねて挙げず、失敗は挙げる。道具が失敗としない結果（node:test の、失敗した todo。Jest の file の status の focused と skipped）は skip と読む。流し直しの前の失敗の行が残る結果は、後の行が成功でも失敗とする。結果の file は 1 回だけ読む。共有の試験の呼び出し（FRAG-3）は、中の試験の題名が分からないので名前で結ばず、結果の file が示す試験の file が同じで、ほかの試験の断片に結ばれない結果の全部を結ぶ。1 つの file にこの呼び出しが 2 つ以上在る時は、同じ結果をその全部に結ぶ。結ばれる結果が無い呼び出しと、結ばれた結果に失敗か skip が 1 件でも在る呼び出しは、成功に数えない。試験の file を示さない結果は、呼び出しに結ばない。`.each`・`.for` の試験には、値の所を任意の文字列とした題名に合う結果を結ぶ。題名がそのまま合う試験が在ればそちらに、無ければ、題名の値でない文字の多い方に結び、同じ長さなら 2 つの断片に結ぶ名前として失敗にする。vitest・jest の JSON では、結果の一番外の題名だけを試験の題名と照らし、題名が 1 つずつ在る時（ancestorTitles）は全体の一致だけを採る。JUnit XML と全体の名前だけの JSON では、試験の題名で始まる名前も採り、2 つの題名で始まる時は長い方に結ぶ。Python の試験は、file が在っても classname のクラスまで照らす。file か Go の package が失敗で、その中に失敗の結果が 1 件も無い時（試験の外の失敗）は、その中の試験の全部に失敗を結び、その中に試験の断片が無ければ、結ばれない失敗とする。題名の合う試験が在る結果は、その試験に `@verifies` が無くても、共有の試験の呼び出しに結ばない。共有の試験の呼び出しの在る file に、題名が文字列でない試験、describe・it・test の呼び出しを中に持つ一番外の文（for・if・ブロックなど）、`@verifies` の無い一番外の呼び出し（beforeAll・afterAll・beforeEach・afterEach と、vi・jest のメンバーの呼び出しを除く）のどれかが在る時は、残りの結果がどの試験の物か決まらないので、呼び出しを成功に数えず、決まらない物とその行を挙げて失敗にする。題名が値の差し込みだけの `.each`・`.for`（`%s` など、どの題名にも合う物）で `@verifies` の在る物も、同じ file にこれらの物か共有の試験の呼び出しが在る時は、同じ失敗にし、結果を結ばない。共有の試験の呼び出しも、題名が値だけの `.each` が同じ file に在る時は決まらない。どちらも無い file では、失敗にしない。file 全体が 1 つの試験の file（TRACE-9）には、その file を示す結果の全部を結ぶ。結果が無い場合と、1 件でも失敗か skip が在る場合は、`@verifies(<言語>)` で挙げたどの言語でも成功に数えない。results の欄が在る時、設計・細かい決め・要求・受け入れ条件を直に指す試験の結果に失敗か skip が 1 件でも在れば、その試験の名前と指す ID と file と行を挙げて check を 1 回だけ失敗にする。項目の確かめ方、coverage の欄の有無と mode、要求への到達、同じ言語の別の試験の成功に依らない。結果を言語ごとに分けた試験（COVER-6）では、分けた後の結果を、項目の掛かる言語の全部で見る。項目の掛からない言語の失敗は、その項目の失敗にしない。`@verifies(<言語>)` の言語は、成功として数える言語だけを決め、失敗を見る言語を狭めない。要求の失敗とカバレッジの失敗は、同じ試験の失敗だけが理由の時は挙げず、件数と未達の ID にだけ数える。

### Acceptance Criteria

- **COVER-5-01**: test/core/ssot-coverage.test.ts の「1. the ties of the test results to the test fragments」の試験が成功する（vitest の file・go test -json の package・JUnit の entry の tests・Rust の module のパス・Python の module・入れ子の suite で結び、2 つの断片に結ぶ名前を失敗にする）。 [test]
- **COVER-5-02**: test/core/ssot-coverage.test.ts の「10. a call of tests that another file holds, with @verifies」の試験が成功する。 [test]
- **COVER-5-03**: test/core/ssot-coverage.test.ts の「11. the results of a test of .each」の試験が成功する。 [test]
- **COVER-5-06**: test/core/ssot-coverage.test.ts の「17. a test with a failed or skipped result fails the check, once」で、設計・細かい決め・要求・受け入れ条件を直に指す試験の失敗と skip が、coverage の 3 つの設定のどれでも 1 件の失敗になり、同じ試験が成功した時は失敗が無く、言語ごとに分けた結果では、項目の掛からない言語の skip が失敗にならず、印に無くても項目の掛かる言語の失敗と skip が失敗になる。 [test]
- **COVER-5-05**: test/core/ssot-coverage.test.ts の「15. results that would pass, or fail, a test that they are not of」の試験が成功する。 [test]
- **COVER-5-07**: test/core/ssot-coverage.test.ts の「a failed or skipped result that ties to no test」で、結ばれない失敗が、markers・results・coverage の欄の無い設定のどれでも、結果の file ごとに 1 件の失敗になる（候補の無い file、対象の外の file、`@verifies` の無いループ、Go の TestMain・bats の teardown_file・pytest の import・Vitest の file の読み込みの失敗を含む）。結ばれない skip は、題名が文字列でない試験か、試験を持つ文に `@verifies` が在る file でだけ失敗になり、「決まらない」失敗と重ならない。成功の結果と、道具が失敗としない結果（node:test の todo、Jest の focused・skipped、flakyFailure）は失敗にならない。 [test]
- **COVER-5-04**: test/core/ssot-coverage.test.ts の「12. a test file without a test unit, one test by the annotation at its head」の試験が成功する。 [test]

---

## COVER-6: 他の言語のコードを生成する glob の断片と生成物を、生成先の言語に数える

**Derived from**: requirement | **Area**: COVER

fragments の glob の targets に挙げた言語ごとに、その glob の断片を数え、generated の file を、その行の items の ID の、その file の言語の実装に数える。coverage の languageNames が在る時、言語ごとに 1 回ずつ動く試験の子の試験は、名前の語の並びが言語の名前（1 つか一覧）の 1 つに当たる言語に数え、動いていない言語・子が失敗した言語を成功にしない。

### Acceptance Criteria

- **COVER-6-01**: test/core/ssot-coverage.test.ts の「3. targets, generated files and languageNames」の試験が成功する。 [test]

---

## COVER-7: 試験の @verifies の括弧の言語で、試験を数える言語を指定する

**Derived from**: requirement | **Area**: COVER

試験のうち `@verifies(<言語>) <ID>` の形の物は、その ID について、file の言語でなく括弧の言語に数える。1 つの ID の 2 つの印の言語は合わせる。括弧が言語を指さない場合と、空白の後・`@implements` の後の括弧は、ID でない語として失敗にする。

### Acceptance Criteria

- **COVER-7-01**: test/core/fragments/index.test.ts の「the language of @verifies」と、test/core/ssot-coverage.test.ts の「counts a test of a TypeScript file marked @verifies(go) for Go」「counts it for the language of the mark and not for the language of its file」「fails a mark whose parentheses name no language」の試験が成功する。 [test]

---

## COVER-8: カバレッジの数を、言語ごとに、満たした数と全体の数と未達の ID で出す

**Derived from**: requirement | **Area**: COVER

check の要約の 1 行目（requireRequirementTrace を緩めた時は、TRACE-10 の行の次）にカバレッジの mode を書き、設計・細かい決め・要求のそれぞれを言語ごとに `<満たした数>/<全体の数>` と未達の ID で、試験で確かめる受け入れ条件を同じ形で出し、DB（dialects）ごとには数えない事を 1 行で書く。binding の在る種類が Instance を 1 件も選ばない場合を失敗にし、binding の無い種類は `none (no instances)` と出す。満たした数には、試験以外で確かめる項目（COVER-11）を入れず、実装の揃ったその項目の ID を、「verified without a test」として未達の ID と分けて並べる。

### Acceptance Criteria

- **COVER-8-01**: test/core/ssot-coverage.test.ts の「passes the well-formed project in the mode markers, the mode the first line of the summary」「passes a kind that no binding of ssot.config.yaml binds, as none (no instances)」「negative control: fails a kind whose binding is there and selects no Instance」で、要約の 1 行目が mode、binding の無い種類が none、binding が在って何も選ばない種類が失敗になる。 [test]

---

## COVER-11: 受け入れ条件の全部を試験以外で確かめる項目には、試験を求めない

**Derived from**: requirement | **Area**: COVER

受け入れ条件が 1 つ以上在り、全部の verificationMethod が review・demo・inspection・analysis のどれかである要求・設計・細かい決めには、coverage の markers と results のどちらの mode でも試験を求めず、実装だけを求める。受け入れ条件の無い項目と、verificationMethod が test・無し・一覧に無い値の条件が 1 つでも在る項目には、試験を求める。file・doc だけに掛かり、verificationMethod が test の条件の無い項目にも、試験を求めない。試験を求める項目が 1 つも無い時は、試験の断片が 1 つも無い事と、verificationMethod が test の受け入れ条件が 1 つも無い事を失敗にしない。この判定は 1 か所で行い、項目と受け入れ条件（coverage の criteria）の失敗と集計の全部で使う。

### Acceptance Criteria

- **COVER-11-01**: test/core/ssot-coverage.test.ts の「13. the items verified otherwise than by a test, and the records of their verification」のうち、「does not ask for a test of a design item whose only acceptance criterion is verified by %s」で 4 つの方法の項目が両方の mode で失敗にならず、「still asks for its implementation」と「negative control: asks for a test, as before, of a design item that %s」で実装と、条件の無い項目などの試験が求められ、「takes a requirement and a decision the same way」で要求と細かい決めも同じになり、「asks a project whose design items are all of documents for no test fragment」と「asks a project whose items ask for no test for no acceptance criterion verified by test, in the default setting of criteria」で、文書だけの設計の project が、試験の断片と test の受け入れ条件の無い事で失敗にならず、試験を求める項目が在ると失敗になる。 [test]

---

## COVER-12: 試験以外で確かめた記録を照らし、確かめ方ごとの数を足し合わせずに出す

**Derived from**: requirement | **Area**: COVER

受け入れ条件の evidence（省ける。リポの file の path と、SSOT のほかの項目の ID の並び）を、試験以外で確かめた記録とする。git で管理していない path、どの項目にも無い ID、その条件の項目自身とその受け入れ条件の ID を、受け入れ条件の ID を挙げて失敗にし、記録に数えない。verificationMethod が test の条件の evidence は、数え方を替えない。check の要約に、設計・細かい決め・要求・受け入れ条件ごとに、試験で確かめた数、試験以外で確かめて記録の在る数と ID、まだの数と ID（試験が無い物と記録が無い物を分ける）を並べ、足し合わせない。mode が results の時は、試験で確かめた数を成功した結果の在る物の数と ID で出し、まだの物を、結果が失敗か skip の物・試験の印は在るが結ばれる結果が 1 件も無い物・試験が無い物に分ける。1 つの項目は 1 つにだけ数え、言語ごとに違う時は、失敗か skip、試験が無い、結果が無いの順で先に当たる物とする。項目の記録は、全部の受け入れ条件に記録が在る時に在るとする。記録が無い事は失敗にしない。項目を直に指す試験が在る時は、試験で確かめた物に数え、その試験の結果が失敗か skip の時は、記録が在っても、失敗か skip の物に数える（check の失敗は COVER-5）。

### Acceptance Criteria

- **COVER-12-01**: test/core/ssot-coverage.test.ts の「counts apart the items verified by a test, otherwise with a record, and not yet, and the acceptance criteria the same way」「counts such an item as verified by a test when a test names it, and not by the tests of what satisfies it」で 3 つの数が分かれて出て、「in the mode results, counts apart the items with a passed result, a failed or skipped one, a test and no result, and no test」で results の内訳が分かれて出て、「fails for %s in evidence, which is no record, whatever the method」「fails for %s in the evidence of a criterion, which is no record of it」で、無い file・管理していない file・無い ID・自分自身の ID が失敗になる。 [test]
- **COVER-12-02**: test/ssot/standard-contracts.test.ts の「passes the evidence of an acceptance criterion: paths and IDs」と「negative control: evidence with %s」で、path と ID の一覧が契約に受け付けられ、一覧でない値と空の文字列が違反になる。 [test]

---

## COVER-13: コードの在る要求と試験の在る要求の、件数と割合を出す

**Derived from**: requirement | **Area**: COVER

check の要約に、全部の要求を分母として、コードが紐づく要求の件数と割合、試験が紐づく要求の件数と割合を 1 行で出す。受け入れ条件の全部を試験以外で確かめる要求は、その要求か受け入れ条件を直に指す試験が在る時だけ試験の在る要求に数え、無い時は数えずに件数を別に出す。割合は 0.1% の単位で切り捨て、全部の時だけ 100%、1 件も無い時だけ 0% とし、切り捨てて 0% になる物は 0.1% 未満と出す。要求が 1 件も無い時は、割合を出さない。

### Acceptance Criteria

- **COVER-13-01**: test/core/ssot-coverage.test.ts の「16. the ratios of the requirements」で、件数と割合が出て、試験以外で確かめる要求が試験の割合に入らず、1000 件の内の 999 件が 100% にならず、3000 件の内の 1 件が 0% にならず、要求が 0 件でも割り算をしない。 [test]

---

## COVER-14: 別の commit の試験の結果と、何の結果かが分からない結果を、結果が無いのと同じに扱う

**Derived from**: requirement | **Area**: COVER

results の行（`{ file, tests }` の形）に testedCommit が在る時、その path の file（試験の job が結果の横に書く、commit の全桁の hash の 1 行）が HEAD と同じで、作業ツリーに未 commit の変更（変えた file・stage した file・git が無視しない新しい file。results の結果の file とその横の file は除く）が無い時だけ、その行の結果を読む。testedArtifact（`{ sha256, file }`）が在る時は、file の path の組んだ物の sha256 が、sha256 の path の file の 1 行（sha256sum の出力の形も採る）と同じ時だけ読み、commit と作業ツリーは見ない。違う時、横の file が無いか hash でない時、組んだ物が読めない時は、その行の結果の file を読まずに結果が無い物とし、理由を挙げて、行ごとに 1 回 check を失敗にする。古い結果の中の失敗は、直っている事が在るので挙げないが、行の失敗で check が失敗するので、成功には見えない。横の file が hash かどうか、組んだ物が今のソースから作られたかは、結果を作る job の責務で、check は照らさない。変更は利用者とリポの git の設定に依らずに見る（submodule の中の変更と別の commit、新しい file を隠す設定、file の監視の道具の答えを使わない）。人が git に見ないように印を付けた file（update-index の --assume-unchanged と --skip-worktree。sparse checkout の外の file を含む）の変更と、実行の許可を持てない file system（core.fileMode が false）での許可の変更は、git が出さないので見えない。どちらの欄も無い行と文字列の行の読み方は変えない。JUnit XML の property は読まない。

### Acceptance Criteria

- **COVER-14-01**: test/core/ssot-result-target.test.ts の「of a commit」で、HEAD の結果だけが、変更の無い作業ツリーで数えられ、別の commit の結果・横の file の無い結果・hash でない横の file の結果・未 commit の変更が在る時の結果が、理由の在る 1 件の失敗になって数えられない。 [test]
- **COVER-14-02**: test/core/ssot-result-target.test.ts の「of an artifact」で、sha256 の合う組んだ物の結果だけが、commit と作業ツリーに依らずに数えられる。 [test]
- **COVER-14-03**: test/core/ssot-result-target.test.ts の「fails by the entry, and lists no failure of the old results」で、古い結果の失敗が挙がらずに check が失敗し、「reads the results as before without the fields」で、欄の無い行の結果が今までどおり数えられる。 [test]

---

## COVER-15: 試験以外で確かめる受け入れ条件の記録を、設定で必須にし、確かめ方を複数書ける

**Derived from**: requirement | **Area**: COVER

coverage の evidence が error の時、試験以外（inspection・analysis・review・demo）で確かめる受け入れ条件に記録（evidence）が無ければ、条件の ID と欠けた確かめ方を挙げて check を失敗にする。省いた時と count の時は、今までどおり数えるだけにする。試験の網羅の criteria とは別の値にする（criteria の既定は error なので、同じ値に従わせると、何も書いていない設定で失敗が増える）。受け入れ条件は、verificationMethod と evidence の代わりに verificationMethods に確かめ方を複数書ける。all は並べた全部を、any はどれか 1 つを求め、確かめ方ごとに、その記録を evidence に書く。all の中の test には試験を、ほかの確かめ方にはそれぞれの記録を求める。any に test が在る時は、試験か、ほかの確かめ方の記録のどちらか 1 つを求め、どちらも無い時は試験の無い条件として criteria の値に従う。試験の代わりになる記録は、書いてあるだけでなく、照らして在る物に限る（coverage の欄が無い時も同じ）。記録の file と ID の照らし方（COVER-12）は、書き方に依らず同じにする。verificationMethods と、verificationMethod か evidence の両方を書いた条件は、型の誤りにする。

### Acceptance Criteria

- **COVER-15-01**: test/core/ssot-verification-ways.test.ts の「the records that coverage.evidence asks for」で、4 つの確かめ方のどれでも、記録の無い条件が evidence が error の時だけ失敗になり、記録の在る条件と試験で確かめる条件が失敗にならない。 [test]
- **COVER-15-02**: test/core/ssot-verification-ways.test.ts の「a criterion of several methods」で、all は 1 つ欠けても失敗になり、any は 1 つで満たされる。 [test]
- **COVER-15-03**: test/ssot/standard-contracts.test.ts の「passes an acceptance criterion of several methods, all of them or one, each with the evidence of its own」と「negative control: several methods with %s」で、all と any の形だけが型に合う。 [test]

---

## COVER-9: 要求の実装と試験を、要求を満たす設計を通して数える

**Derived from**: requirement | **Area**: COVER

ssot の欄が在る時、check の要求の要約（実装の在る要求・試験の在る要求の数）は、fragments の欄の有無に依らず、要求を直に指す注釈に加え、要求を満たす設計と細かい決めを `@implements`・`@verifies` で指す断片と annotation の source の注釈を、その要求の実装・試験に数える。実装には、カバレッジと同じく、断片のほか files の file・docs の文書・generated の生成物も数える。実装の無い要求と試験の無い要求を、要求の ID を挙げて失敗にする。試験以外で確かめる要求（COVER-11）と、file・doc の設計だけに満たされて試験で確かめる受け入れ条件の無い要求には、試験を求めない。results の欄も在る時は、coverage の mode に依らず、coverage の欄が無い時も、要求の試験の結果（1 件も無い・失敗か skip）を、試験の断片に結んだ結果（COVER-5）で、要求と受け入れ条件、要求を満たす設計と細かい決めを指す試験を通して決め、結果の題名の中の ID は使わない。1 つの題名が 2 つの試験に合う等で、結果がどの試験の物か決まらない事も、mode に依らず失敗にする。試験が在って結果が 1 件も結ばれない要求を失敗にする。失敗か skip の結果は、試験の失敗として挙げる（COVER-5）。coverage の欄が在り、カバレッジの失敗が同じ要求の同じ欠けを挙げている時は、要求の側では挙げない。fragments の無い設定では、結果の題名の中の ID で決める（TRACE-22）。

### Acceptance Criteria

- **COVER-9-02**: test/core/ssot-coverage.test.ts の「14. the results of each requirement, by the tests that they tie to」の試験が成功する。 [test]
- **COVER-9-01**: test/core/ssot-annotations-settings.test.ts の「3. the requirements implemented and tested through the design items」で、fragments の在る設定ではどの設計にも満たされない要求だけが失敗になり、fragments の無い設定では、要求か、要求を満たす設計を指す注釈の無い要求の全部が失敗になる。 [test]

---

## VALUE-1: 同じ対象の同じ性質に、重なる範囲で違う値を書いた 2 件を失敗にする

**Derived from**: requirement | **Area**: VALUE

ssot の values が true の時、設計と細かい決めの values のうち、subject と property が同じで、language と dialect が重なる（省いた欄は全部の言語・DB と重なる）2 件の value が違う場合に、check を、両方の ID と file と範囲を挙げて失敗にする。見た value が 0 件の場合も失敗にする。

### Acceptance Criteria

- **VALUE-1-01**: test/core/ssot-values-docs.test.ts の「1. values」で、重なる範囲で一致する値が成功し、重なる範囲で違う値が両方の ID と file を挙げた失敗になり、言語か DB が別の値は失敗にならず、値が 0 件の場合が失敗になり、values の無い設定では比べない。 [test]

---

## VALUE-2: 設計に書いたエラーの名前を、その設計を実装する断片に求める

**Derived from**: requirement | **Area**: VALUE

ssot の values が true の時、設計と細かい決めの values の property が error の value（エラーの名前）が、その項目を `@implements` で指す断片の本文のどれにも書かれていない場合に、check を、エラーの名前と項目の ID を挙げて失敗にする。名前は書いたとおりの文字列で探し、意味は読まない。

### Acceptance Criteria

- **VALUE-2-01**: test/core/ssot-values-docs.test.ts の「fails for the name of an error that no fragment naming the item holds」と「fails for the name of an error that only a fragment of another item holds」で、項目を実装する断片に無いエラーの名前が失敗になる。 [test]

---

## DOCS-1: embedoc の部品 ssot_text で、SSOT の項目の文を md に差し込む

**Derived from**: requirement | **Area**: DOCS

embedoc の部品 ssot_text は、`<!--@embedoc:ssot_text id="<ID>" field="<欄>"-->` の印に、root（既定は作業の folder）の SSOT の、その ID の Instance の欄の文を書く。field を省くと、説明は text を、ほかの項目は statement を書く。1 回の build で、1 つの root の Instance は 1 回だけ読む。

### Acceptance Criteria

- **DOCS-1-01**: test/embedoc/ssot-text.test.ts の「ssot_text writes a text field of an Instance」と「does not depend on embedoc at run time」の試験が成功する。 [test]

---

## DOCS-2: ssot_text の印が SSOT と合わない場合は embedoc の build を失敗にする

**Derived from**: requirement | **Area**: DOCS

ssot_text の印に id が無い場合、その ID の Instance が無い場合、指定した欄が無いか文字列でない場合に、印の在る md を挙げて embedoc の build を失敗にする。

### Acceptance Criteria

- **DOCS-2-01**: test/embedoc/ssot-text.test.ts の「ssot_text fails the build of embedoc」の試験が成功する。 [test]

---

## DOCS-3: embedoc の差し込みの印の外の文を失敗にする

**Derived from**: requirement | **Area**: DOCS

ssot の docs の glob の md で、embedoc の差し込みの印の塊の外に在る、見出しでも空行でも印でも実装の印（DOCS-8）でもない行を、check で md と行と文を挙げて失敗にする。docs の glob がどの md も選ばない場合も失敗にする。

### Acceptance Criteria

- **DOCS-3-01**: test/core/ssot-values-docs.test.ts の「2. documents」で、見出し・空行・印の塊だけの md が成功し、印の外の行が md と行を挙げた失敗になり、md を選ばない glob が失敗になり、docs の無い設定では md を読まない。 [test]

---

## DOCS-4: 機械が読む md と生成物の md を、印の外の文の検査から外す

**Derived from**: requirement | **Area**: DOCS

docs の検査は、`!` で始まる glob が選ぶ md と、generated の glob の md を読まず、md の頭の front matter を印の外の文に数えない（CRLF の改行を含む）。

### Acceptance Criteria

- **DOCS-4-01**: test/core/ssot-values-docs.test.ts の「takes the documents of a pattern of ! out of the check, and reads them without the pattern」「does not read a generated document, and reads the same document when generated does not hold it」「passes over the front matter of a document with CRLF line endings, and fails for the line after it」の試験が成功する。 [test]

---

## DOCS-5: 差し込みの印は、embedoc と同じ規則で読む

**Derived from**: requirement | **Area**: DOCS

印の塊は embedoc の読み方と同じ規則で読む。front matter の後の印だけを読み、code block の中の印は印にせず、終わりの印の無い始まりの印は塊を始めず、塊は入れ子にしない（始まりの後の最初の終わりの印で閉じる）。印のコメントの形は embedoc.config.yaml の、md に当たる最初の target の comment_style（既定は html）で決め、知らない comment_style を失敗にする。

### Acceptance Criteria

- **DOCS-5-01**: test/core/docs-check.test.ts の試験と、test/core/ssot-values-docs.test.ts の「reads the markers in the comment style of the target of embedoc.config.yaml」「fails for an unknown comment style of embedoc.config.yaml」の試験が成功する。 [test]

---

## REVIEW-1214: review の文脈 ssot-trace は、項目と、それに結ばれた断片と試験の本文を渡す

**Derived from**: requirement | **Area**: REVIEW

speckeeper review の文脈 ssot-trace は、対象の各項目（SSOT の Instance）を YAML で、その ID を `@implements` で指す断片と、その ID かその受け入れ条件を `@verifies` で指す試験を、file のパスと断片の名前（同じ file に同じ名前の断片がある時は何番目か）と本文とともに渡し、ほかの項目の断片は渡さない。行の番号は渡さない。

### Acceptance Criteria

- **REVIEW-1214-01**: test/review/ssot-trace-context.test.ts の「holds the item, its fragment and its test with their files, names and texts, and not the fragment of another item」「tells two fragments of one name in a file by their order among the fragments of the item」と「reads the registry of the specs of the config without ssot, with no fragment」の試験が成功する。 [test]

---

## REVIEW-1215: ssot-trace の review の記録は、項目・断片・試験の本文が変わると古くなる

**Derived from**: requirement | **Area**: REVIEW

ssot-trace の文脈は断片と試験の本文を packet に含めるので、review の記録は、対象の項目、それを実装する断片、それを確かめる試験の本文のどれかが変わると、review の gate（REVIEW-001）で古い記録として失敗になり、項目が変わった時はその項目を、断片か試験が変わった時は、変わった断片か試験の file と名前と、それが結ばれた項目と要求を挙げる。ほかの項目の断片だけが変わった場合と、断片の位置だけがずれた場合は古くならない。

### Acceptance Criteria

- **REVIEW-1215-01**: test/review/ssot-trace-context.test.ts の「takes the record as fresh while nothing changed, and while only a fragment of another item changed」「takes the record as stale after a change of the text of the fragment of the item」「takes the record as stale after a change of the text of the test of the item」「takes the record as stale after a change of the item, naming the item as the changed input」「names the block of code or test that changed and the requirement that its item satisfies」「takes the record as fresh after a line is added before the fragments and the tests」「takes the record as fresh after the fragment of another item before it has more lines」の試験と、test/review/fingerprints.test.ts の「names the side that changed, after a change of %s only」の試験が成功する。 [test]

---

## SCOPE-005: DO-178C・LOBSTER と同じ水準の追跡と検証は、規格への適合を表さない

**Derived from**: requirement | **Area**: SCOPE

NFR-001 の DO-178C・LOBSTER と同じ水準の追跡と検証は、CR-003 の制約の下で行い、規格への適合を表さない。speckeeper で出来るのは、追跡と網羅の確認と、その記録までとする。

### Rationale

提案（確認前）。この版は、NFR-001 の水準をまだ満たしていない

### Acceptance Criteria

- **SCOPE-005-01**: test/design/repo-invariants.test.ts の「SCOPE-005 names the standard and the tool of NFR-001 in no message, no command and no page of the user」で、src/・templates/・contracts/・ssot/standard/ の file と、cli-contract.yaml・README.md・CLI の説明書に、NFR-001 が挙げる規格と道具の名前が 1 つも無い。 [test]

---

## REVIEW-1216: 不一致の解消に要る見直しの記録を、要求の変更とコードの変更で別にする

**Derived from**: requirement | **Area**: REVIEW

要求とコードの不一致の解消に要る見直しの記録は、要求の変更による物とコードの変更による物で別にする。コードの側の変更による不一致は、要求の文の更新では解消されない。

### Acceptance Criteria

- **REVIEW-1216-01**: test/review/verification-packets.test.ts の「tells a change of the code from one of the requirement, and does not settle the one by the other」の試験が成功する。 [test]

---

## TYPE-10: 互いに排他と宣言した項目が同時に有効である事を失敗にする

**Derived from**: requirement | **Area**: TYPE

要求・設計・細かい決めは、同時には成り立たない同じ種別の項目の ID を excludesTargets に書ける（どちらか片方に書けばよい）。check は、書いた 2 件が同時に有効である時、両方の ID と file と重なる範囲を挙げて失敗にする（1 組に 1 回）。有効とは SSOT に在る事で、確認前（confirmation が unconfirmed）の要求は提案なので有効としない。設計と細かい決めは、appliesTo の言語と DB（dialects。省いた欄は全部）が両方とも重なる時に、同時に有効とする。存在しない ID と、ほかの種別の項目を指す事は、ssot-contracts validate の失敗にする。関係の種別（impact がたどる影響の向き）には加えない。

### Rationale

今の関係の種別（implements・satisfies ほか）と relationNotes（文の注記）には、排他を表す物が無い。設計と細かい決めは、関係の欄をそもそも持たない。欄を 1 つだけ足し、有効かどうかは今の confirmation と appliesTo で決める

### Acceptance Criteria

- **TYPE-10-01**: test/core/ssot-exclusions.test.ts で、確認済みの要求の組と、言語・DB の重なる設計・細かい決めの組が、どちらに書いても 1 件の失敗になり、確認前の要求を含む組と、重ならない組が失敗にならない。 [test]
- **TYPE-10-02**: test/ssot/standard-contracts.test.ts で、存在しない ID を指す排他と、ほかの種別を指す排他が relation の失敗になる。 [test]

---

## VALUE-3: ソースコードと SSOT の矛盾に、項目の値・エラーの名前とコードの食い違いを含める

**Derived from**: requirement | **Area**: VALUE

ソースコードと SSOT の矛盾には、項目に書いた値とエラーの名前が、その項目に結ばれたコードと食い違う事を含める。エラーの名前は VALUE-2 で照らす。値は、ssot の values が true で、values の行に inCode が true と書いた物だけを照らす。その値の言語（無ければ項目の言語。その項目のコードが在る言語に限る）ごとに、項目を `@implements` で指す断片の字句（コメントを除く）のどれかに、同じ値の定数（数は書き方〔16 進・桁の区切り・型の接尾辞〕に依らず同じ値、真偽は語、文字列は語の途中でない一致。文字列の字句の中も見る）が在る事を求め、無ければ項目の ID・値・言語を挙げて check を失敗にする。コードが計算する値・設定から読む値・別の項目の断片に在る定数は、字句では分からないので、inCode を書かない。同じ値の別の定数が断片に在る時は、食い違いを見つけられない。

### Rationale

全部の値に字句を求めると、計算した値や別の断片の定数を使う正しいコードが失敗になる。書いた人が「コードに定数が在る」と言った値だけに掛ける

### Acceptance Criteria

- **VALUE-3-01**: test/core/ssot-code-values.test.ts で、SSOT の値だけを変えた時と、1 つの言語のコードの値だけを変えた時が、値と言語を挙げた失敗になり、コメントの中の値を数えず、inCode の無い値・計算した値・コードの無い言語が失敗にならない。 [test]
- **VALUE-3-02**: test/core/ssot-code-values.test.ts の「finds %j as a literal of its value」で、数・文字列・真偽の書き方ごとに、同じ値の字句だけが見つかる。 [test]

---

## ROLE-1: 役割をエージェントに割り当てる仕組みは、役割ごとの依頼の形と結果の受け渡しの形を持つ

**Derived from**: requirement | **Area**: ROLE

役割をエージェントに割り当てて動かすための仕組みは、役割ごとの依頼の形と、結果の受け渡しの形を持つ。

### Rationale

提案（確認前）。この版には実装が無い



---

## ROLE-2: 役割と、1 人が兼ねてはいけない役割の組は、標準の型 speckeeper.role の Instance に書く

**Derived from**: requirement | **Area**: ROLE

役割は、標準の型 speckeeper.role の Instance 1 件に、名前・説明・担う者（heldBy。agent か、人だけの human）・兼ねてはいけない役割（separatedFrom）・検証の記録に付ける署名の種類（signsAs。作成の author か、監査の audit）で書く。

どの役割を置き、どの組を分けるかは使う側が決める。型にもコードにも、既定の役割と組を持たせない。組はどちらか片方に書けば足りる。

### Acceptance Criteria

- **ROLE-2-01**: test/review/roles.test.ts の「takes the roles of the example, with those that one must not hold together and the one of people only」の試験が成功する。 [test]
- **ROLE-2-02**: test/review/roles.test.ts の「negative control」で始まる試験が成功する。 [test]

---

## ROLE-3: check は、照合の済んだ署名の鍵の指紋を、役割の宣言と照らす

**Derived from**: requirement | **Area**: ROLE

役割の Instance が 1 件でも在る時、check は、要求ごとの検証の記録に付いた照合済みの署名を役割と照らす。1 つの鍵が、兼ねてはいけない 2 つの役割の署名をした記録を失敗（SIGNER-001）にする。signsAs の在る役割の署名が欠けた記録を、欠けた役割を挙げて失敗（SIGNER-002）にする。署名をする役割が 1 つでも在れば、作成の署名は、それをする役割が無くても求める。同じ種類の署名をする役割が複数在る時は、その種類の署名が 1 つ在れば足りる。記録が無い・手で直された・古い要求は、その失敗（VERIFY-001〜VERIFY-003）が先に在るので、欠けた役割を挙げない。署名をする役割が在るのに、設定に `ssot.verification` が無く記録を読まない時も失敗（SIGNER-003）にする。段（VERIFY-9）が recorded の時は、署名を求めないと決めた設定なので、役割を署名と照らさず、その事を要約に出す。audited の時は、監査をする役割が無くても、監査の署名を求める。

者の別は、鍵の指紋だけで数える。名前・エージェント・model・adapter の違いは、別の者の根拠にしない。2 つとも同じ種類の署名をする組は、署名に役割の ID（VERIFY-6 の roleId）が在る時だけ確かめる。役割の ID の在る署名は、その役割の署名とだけ数える。片方が署名しない組と、役割の ID の無い署名が在る同じ種類の組は、記録からは確かめられないので、要約に数と名前を出す。人だけが担う役割も、鍵からは人とエージェントを区別できないので、数だけを出す。

### Acceptance Criteria

- **ROLE-3-01**: test/review/roles.test.ts の「fails for one key that signed as two roles to be held apart, written on %s」「fails for the key that holds both, whoever else signed」「passes two keys, one key as two roles that may be one, and one key on two records」の試験が成功する。 [test]
- **ROLE-3-02**: test/review/roles.test.ts の「fails for a record without the signature of a role, and names the roles」「tells two roles of one kind of signature by the roles that the signatures name, and a role of another kind by its name when there is one」「asks no signature of a record that is %s, which fails for that」「fails when the roles sign and no record is read」の試験が成功する。 [test]
- **ROLE-3-03**: test/review/roles.test.ts の「says how many pairs the keys tell, and which they do not」「says nothing without a role」の試験が成功する。 [test]

---

## ROLE-4: 役割の検査は、照合の済んだ署名だけを受け取る

**Derived from**: requirement | **Area**: ROLE

役割の検査が受け取る署名は、照合の済んだ署名の型（CheckedSignature）だけとし、記録に書かれた署名の欄（役割と鍵の指紋）は渡せない形にする。この型の値を作るのは 1 か所（src/review/signatures.ts）だけとし、検証の状態（VERIFY-2）も同じ物を受け取る。記録の欄は書いた者の自己申告なので、役割の署名に数えない。署名を照らす機能が入るまでは、照合の済んだ署名を 0 件として検査するため、署名をする役割の在る project の今の記録は、段が signed か audited の時、署名が書かれていても全部が失敗（SIGNER-002）になる。

### Acceptance Criteria

- **ROLE-4-01**: test/review/roles.test.ts の「fails for the roles whose signatures are only written in the record」「says nothing of the roles to a project without one」の試験が成功する。 [test]

---

## DOCS-6: API の説明を、型情報とコメントから機械的に生成して差し込む

**Derived from**: requirement | **Area**: DOCS

人が読む文書（README を含む）の API の説明は、ソースの型情報とコメントから機械的に生成し、embedoc の差し込みで文書に書く。手で書いた API の説明を文書に置かない。

### Rationale

提案（依頼者の返事待ち）

### Acceptance Criteria

- **DOCS-6-01**: test/docs/embeds.test.ts の「the API of a module from its types and comments」で、interface の欄の名前・型・コメントと、module の公開の値とコメントの 1 文目が表に出て、宣言の無い型を指す印が build の失敗になる。 [test]

---

## DOCS-7: 文書の例のコードを、試験の file の区間から差し込む

**Derived from**: requirement | **Area**: DOCS

人が読む文書（README を含む）の例のコードは、試験の file の `#region <名前>` から `#endregion` までの区間を、embedoc の部品 test_example（`src/embedoc/index.ts` の testExample）で差し込んで書く。区間の行は共通の字下げを除き、file の言語の code block にする。区間が無い・閉じない・2 回宣言された場合と、参照する file が無い場合は、embedoc の build を失敗にする。

### Rationale

提案（依頼者の返事待ち）

### Acceptance Criteria

- **DOCS-7-01**: test/docs/readme.test.ts の試験が成功する（README の例の全部が、試験の動かす file の区間である）。 [test]

---

## TRACE-18: 試験の file の補助は、同じ file の試験が確かめる ID に結ぶ

**Derived from**: requirement | **Area**: TRACE

試験の file（fragments の tests と testSupport の glob の file）の、試験の単位でない断片（試験の補助）は、その file の試験が `@verifies` で指す ID（testSupport の file では、その行の items の ID）に結び、補助自身の注釈を要らない。tests の file で、`@verifies` を持つ試験が 1 つも無い file の補助を、check で補助の名前と file と行を挙げて失敗にする。fragments の tests と testSupport の両方の glob に入る file は testSupport の file とし、補助をその行の items の ID に結ぶ。その file の試験には、ほかの試験と同じく `@verifies` を求め、tests の glob の targets をそのまま使う。行の集計（file と断片の数）にも、その file を数える。testSupport の、断片の言語でない file（.sql など）は、file 全体を 1 つの補助とし、行の items の ID に結ぶ。

### Acceptance Criteria

- **TRACE-18-01**: test/core/ssot-fragments-check.test.ts の「1d. the helpers of a test file belong to the IDs that its tests verify, the same in each language」で、各言語の試験の file の補助が試験の ID に結ばれ、ID を指す試験の無い file の補助が失敗になる。 [test]
- **TRACE-18-02**: test/core/ssot-fragments-check.test.ts の「the files of testSupport that the globs of tests select too」の試験が成功する。 [test]

---

## TRACE-19: 実装の断片の @implements は、設計・細かい決め・要求を指せる

**Derived from**: requirement | **Area**: TRACE

実装の断片の `@implements` は、設計・細かい決め・要求を指せる。要求を直に指す断片は、その要求に届く物として数える。説明・外部の物・受け入れ条件など、ほかの種類を指す場合を、check でその ID と種類と file と行を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-19-01**: test/core/ssot-fragments-check.test.ts の「passes for @implements of a requirement, and counts the fragment as reaching it (before the change it failed)」で、要求を指す @implements が成功し、要求に届く断片に数えられる。 [test]

---

## TYPE-11: 型が宣言していない欄を失敗にする

**Derived from**: requirement | **Area**: TYPE

要素（要求・ユースケース・用語ほか）・設計・細かい決め・説明・外部の物の型は、schema に宣言の無い欄を ssot-contracts validate の失敗にする（additionalProperties が false。利用者の Contract が子の型で足した欄は宣言に入る）。

### Acceptance Criteria

- **TYPE-11-01**: test/ssot/standard-contracts.test.ts の「a field that the Contract of an item does not declare」で、要求・用語・ユースケース・設計・細かい決め・説明・外部の物の綴りを誤った欄が失敗になり、利用者の Contract が足した欄は成功する。 [test]

---

## COVER-10: 受け入れ条件の網羅を、失敗にするか数えるだけにするかを設定で選ぶ

**Derived from**: requirement | **Area**: COVER

coverage の criteria が error（既定）の時は、試験の無い受け入れ条件を check の失敗にし、count の時は数えるだけにする。どちらでも、種類ごとの行に、網羅されていて試験の無い受け入れ条件を持つ項目を、ID を挙げて数える。count は項目の網羅の失敗を消さない。

### Acceptance Criteria

- **COVER-10-01**: test/core/ssot-coverage.test.ts の「8. the acceptance criteria, a check apart from the items」で、既定では試験の無い受け入れ条件が失敗になり、criteria が count の時は数えるだけになり、count でも項目の失敗は残る。 [test]

---

## DOCS-8: md の実装の印を、その md が実装する ID として読む

**Derived from**: requirement | **Area**: DOCS

ssot の docs の md の、差し込みの印の塊の外に在る、`@implements` と ID だけを持つ 1 つのコメントの行（実装の印。`<!-- @implements <ID> -->`）を、その md が実装する ID として読み、ssot_text の印の id とともに、言語 doc のカバレッジの実装に数える。実装の印は印の外の文に数えず、SSOT に無い ID を指す実装の印は check の失敗にする。

### Acceptance Criteria

- **DOCS-8-01**: test/core/ssot-values-docs.test.ts の「does not count an implementation mark (<!-- @implements <ID> -->) as text, the same line that the coverage of doc reads」と「fails for an implementation mark that names an ID that the SSOT does not have, as for any annotation」の試験が成功する。 [test]

---

## CONFIG-1: ssot の設定の知らない欄と、違う形の値を失敗にする

**Derived from**: implementation | **Area**: CONFIG

speckeeper の設定（YAML・JSON・TypeScript・JavaScript）の `ssot` の欄の中の知らない欄と、違う形の値を、欄の名前（`ssot.fragments[0].source` のような道筋）を挙げて失敗にする。`ssot` の外の知らない欄は無視する。

### Acceptance Criteria

- **CONFIG-1-01**: test/core/ssot-annotations-settings.test.ts の「the form of the settings ssot」の試験と、test/utils/config-fields.test.ts の、`ssot` の中の知らない欄が失敗になり、`ssot` の外の知らない欄が無視される試験が成功する。 [test]

---

## CHECK-606: annotation の source は、コメントの注釈から spec ID を読む

**Derived from**: record | **Area**: CHECK

`annotation` の source は、`@verifies`・`@implements`・`@traces` の後の spec ID を、コメントの形（`//`・`#`・`--`・`/* */`・`<!-- -->`）に依らず、空白かカンマで区切った一覧として file と行とともに読む。ID は全体を読み（`FR-1.2` は `FR-1` でない）、spec ID でない `.` を含む語で一覧を終える。source の contentPatterns が在ると既定の形に代えてそれで読み、exclude の file は読まない。

### Acceptance Criteria

- **CHECK-606-01**: test/unit/annotation-checker.test.ts の試験が成功する。 [test]

---

## CHECK-607: check --coverage は、関係をたどる網羅と閾値で成否を決める

**Derived from**: record | **Area**: CHECK

`check --coverage` は、source に在る spec を直接の網羅とし、coverage.transitiveRelations の関係で自分を指す spec の全部が網羅された spec を、段を重ねて網羅に数える。この割合とモデルの coverageChecker の割合を、丸めずに coverage.threshold（既定 80）と比べ、下回ると失敗にする。設定に無い種類を指した場合と、relationCoverage の targetModel が登録したモデルでも spec のモデルでもない場合も失敗にし、spec の無い登録済みのモデルは 100% とする。

### Acceptance Criteria

- **CHECK-607-01**: test/core/dsl/checkers.test.ts の「computeTransitiveCoverage」の試験が成功する。 [test]
- **CHECK-607-02**: test/cli/check-sources.test.ts の「check --coverage fails when it measures nothing or too little」と、test/cli/verification.test.ts の CHECK-604 の試験（丸めない比較・targetModel・source の無い場合）が成功する。 [test]

---

## CHECK-608: モデルの lookupKeys で、source の種類ごとに探す名前を変える

**Derived from**: record | **Area**: CHECK

モデルの lookupKeys が在る source の種類では、spec の ID でなく、その名前で source を探し、見つかった物を元の spec の ID の一致として報告と深い検査に渡す。lookupKeys の無い種類では ID で探す。同じ名前を持つ spec が複数在る時は、一致を全部の spec に数える。

### Acceptance Criteria

- **CHECK-608-01**: test/core/dsl/checkers.test.ts の「runGlobalScan with lookupKeyMap」と、test/cli/verification.test.ts の「specs that share a lookup key」の試験が成功する。 [test]

---

## CHECK-609: check は、text と同じ判定を JSON でも出す

**Derived from**: requirement | **Area**: CHECK

`check --format json` は、契約（cli-contract.yaml の components.schemas.CheckReport）の形の JSON の文書 1 つだけを標準出力に出す。実行の見出しと知らせは標準エラーに出し、project の設定やモデルのコードが標準出力に書く物も、標準エラーに向ける。失敗と警告、件数、終了コードは text の時と同じ判定から作り、別に数え直さない。`--coverage` で閾値を下回った網羅率は、text が要約の後に書く失敗なので、網羅率ごとに 1 件の error とし（`--strict` で、覆われない物が在るだけの時は 1 件の warning）、覆われない物は 1 件ずつの警告にせず、coverage に全部を並べる。`--format` を書かない時と text の出力は変えない。

頭には、道具の版と commit（取り出している commit と、それに入っていない変更の file の数。git のリポの外では null）を置く。失敗と警告は 1 件ごとに、見つけた物・重大度・code・ID・欄・文と、場所（文が挙げる file と行。無い時は、その ID が書かれている file と行）を別の欄に分ける。

ssot の欄が在る時は、数え方の段（coverage.mode。coverage を書かない時は none）、coverage.criteria と coverage.evidence の値、requireRequirementTrace を緩めている時の理由と届かない物の件数、種類と言語ごとの件数と割合、要求 1 件ごとの判定を出す。割合は丸めず（0 は 1 件も無い時だけ、100 は全部の時だけになる。text は COVER-13 のとおり 0.1% の単位で書く）、数える物が無い時は null とする。Contract の binding の無い種類は `bound: false` とし、0 件が満たされた物と区別する。

要求の判定は 3 つとする。met（済み）は、実装が在り、求める試験（results を読む時は成功した結果）か、試験以外で確かめる要求では全部の受け入れ条件の記録が在り、coverage を書いた時はそれが掛かる全部の言語で揃い、criteria が error なら試験で確かめる受け入れ条件の全部に試験が、evidence が error なら求める記録の全部が在る物。none（無し）は、実装も試験も記録も無い物。partial（一部）は、その間の物。

### Acceptance Criteria

- **CHECK-609-01**: test/cli/check-json.test.ts の「says what the text says, in the form of the contract」で、ssot の無い設定・coverage の無い設定・markers・results・知らない mode の全部で、標準出力が契約の形の JSON だけになり、失敗の行と件数と終了コードが text と一致する。「is one JSON document when the config of the project writes to stdout, whose text goes to stderr」「says a coverage below the threshold as one error, lists every item that is not covered, and counts what the text counts」の試験が成功する。 [test]
- **CHECK-609-02**: test/cli/check-json.test.ts の「gives the verdict of each requirement, with its languages and its criteria」「counts by the results in the mode results, and by the annotations without coverage」「takes a language and a criterion without a test into the verdict, and the criterion only when it fails」「gives a share that is 0 for none only and 100 for all only」「gives the methods of a criterion with several, and takes a record that one asks for into the verdict only when its lack fails」の試験が成功する。 [test]
- **CHECK-609-03**: test/cli/check-json.test.ts の「gives the commit and the number of the files that changed after it, and null outside a repository」の試験が成功する。 [test]
- **CHECK-609-04**: test/cli/check-json.test.ts の「gives the places of an issue as fields」で始まる試験が成功する。 [test]

---

## COMMON-108: scaffold は、Markdown の Mermaid の flowchart を読む

**Derived from**: record | **Area**: COMMON

scaffold は Markdown の mermaid の code block から flowchart を取り出し、向き・node の ID と題（題の無い初出の node は後の題を採る。二重引用符で囲んだ題は、`]` や矢印を含む任意の文字を、引用符を除いて読む）・題付きの単方向と双方向の辺・classDef・class の割り当てを読む。node の ID と class の名前の文字の規則に合わない class の行は読まない。引用符の無い題の `]` は、Mermaid と同じく題の終わりと読み、題の続きが在る時は、node の ID と直し方を挙げて警告する。flowchart の無い Markdown は無しを返す。

### Acceptance Criteria

- **COMMON-108-01**: test/scaffold/mermaid-parser.test.ts の試験が成功する。 [test]

---

## COMMON-109: scaffold は、辺の題を関係の種別に読み替え、合わない辺を警告する

**Derived from**: record | **Area**: COMMON

scaffold は、辺の題を大文字と小文字を区別せずに関係の種別に読み替え、管理する node に掛かる辺の題がどの種別にも当たらない時は警告して relatedTo とする。管理しない node どうしの辺の題は検査しない。verifiedBy の先が試験の node（class・ID・題のどれかが試験を表す物）でない場合も警告する。

### Acceptance Criteria

- **COMMON-109-01**: test/scaffold/edge-vocabulary.test.ts の「category helpers」「normalizeLabel」「resolveEdges」の試験が成功する。 [test]

---

## COMMON-110: scaffold は、subgraph の題から model のレベルを決める

**Derived from**: record | **Area**: COMMON

scaffold は、node の在る一番内の subgraph の題の語（大文字と小文字を区別しない）から model のレベルを L0〜L3 に決める。題に当たる語が無い時は subgraph の ID の語から決め、subgraph が無いかどちらの語も当たらない時は L0 とする。model の ID の接頭辞は node の ID を大文字と小文字のまま使う。

### Acceptance Criteria

- **COMMON-110-01**: test/scaffold/template-registry.test.ts の「subgraph level inference」「idPrefix derivation」「inferLevelFromSubgraph」と、test/scaffold/mermaid-parser.test.ts の「the level of the nodes of a subgraph (section 3 of the specification)」の試験が成功する。 [test]

---

## COMMON-111: scaffold は、--format の形で spec の data の file を書く

**Derived from**: record | **Area**: COMMON

`scaffold --format yaml` は、spec の data を YAML の file に、入口の index.ts を loadYamlDir で読む形に書く。既定の ts では TypeScript の data と import の index.ts を書く。model の定義はどちらでも TypeScript で書く。

### Acceptance Criteria

- **COMMON-111-01**: test/scaffold/yaml-format.test.ts の試験が成功する。 [test]

---

## COMMON-112: new は、次の番号の ID を持つ要素の file を 1 つ作る

**Derived from**: record | **Area**: COMMON

`speckeeper new <model の ID>` は、model の接頭辞と、同じ形の既存の ID の最大の番号の次の番号（桁は最大の ID に合わせる。無ければ 001）で ID を決め、そのまま compile できる TypeScript の要素を書く。--name は要素の名前にする。登録の無い model の ID と、既に在る file は失敗にし、上書きしない。

### Acceptance Criteria

- **COMMON-112-01**: test/cli/new.test.ts の試験が成功する。 [test]

---

## COMMON-113: 契約に合わない引数の組み合わせを、command を動かす前に失敗にする

**Derived from**: record | **Area**: COMMON

CLI は、契約に無い option、余分な引数、必須の引数か option の不足、同時に使えない option の組を、command を動かす前に契約の入力の誤りの終了コード（2 を宣言した command は 2、ほかは 1）で終える。ssot の command は誤りを JSON で出す。繰り返しの option は、続けて書いた値と、繰り返して書いた値を、書いた順に全部受け取る。

### Acceptance Criteria

- **COMMON-113-01**: test/cli/declared-values.test.ts の「options the contract does not declare」「invocations that leave out or combine what the contract constrains」「several values after one repeated option」の試験が成功する。 [test]

---

## CONFIG-2: 設定の中の相対の path は、設定の file の folder から読む

**Derived from**: record | **Area**: CONFIG

設定の file は作業の folder から上へ探し、設定の中の相対の path（designDir・docsDir・specsDir・sources ほか）は、見つけた file の folder から読む。--config で file を指した時と、設定の file が無い時は、作業の folder から読む。命令行の path（--config・--output・insights の --project-root など）は作業の folder から読み、insights の --config は --project-root から読む。

### Acceptance Criteria

- **CONFIG-2-01**: test/utils/config-loader.test.ts の「the folder the paths of a config are relative to」と、test/cli/config-load.test.ts の「a command run in a folder below the config file」の試験が成功する。 [test]

---

## CONFIG-3: 在るのに読めない設定の file を失敗にする

**Derived from**: implementation | **Area**: CONFIG

設定の file を YAML・JSON・TypeScript・JavaScript から読み、書いていない欄を既定で補う。構文の誤り・読み込み中の例外・解決できない import・object でない中身・知らない拡張子の設定は、既定に置き換えずに command の失敗にする。

### Acceptance Criteria

- **CONFIG-3-01**: test/utils/config-loader.test.ts の「loadConfig rejects a config that exists but cannot be loaded」と、test/cli/config-load.test.ts の、読めない設定で lint が失敗する試験が成功する。 [test]

---

## DEPLOYABILITY-011: bin の bundle は、任意の依存の無い folder でも動く

**Derived from**: record | **Area**: DEPLOYABILITY

配布する `speckeeper` の bin（dist/speckeeper.bundle.mjs）は、任意の依存（@aaac/runtime）を導入していない folder でも起動し、LLM を呼ばない機能（--version・--show-prompt）が動く。

### Acceptance Criteria

- **DEPLOYABILITY-011-01**: test/bundle/isolation.test.ts の「starts without @aaac/runtime installed」と「constructs LLM prompt from isolated directory (--show-prompt)」の試験が成功する。 [test]

---

## IMPACT-704: insights は、spec の関係を ExternalInsight の JSON で出す

**Derived from**: record | **Area**: IMPACT

`speckeeper insights` と `speckeeper/insight-provider` の SpeckeeperInsightProvider は、spec の関係を、種別・影響の伝わる向き・根拠の file と行を持つ辺と、spec の ID と file の対応にして ExternalInsight の形で出す。changedFiles か artifactIds を渡すと、それに掛かる辺だけに絞る。

### Acceptance Criteria

- **IMPACT-704-01**: test/cli/insights.test.ts と test/external/insight-provider.test.ts の試験が成功する。 [test]

---

## IMPACT-705: impact は、SSOT の要求の関係と、結ばれたコードと試験の場所を出す

**Derived from**: requirement | **Area**: IMPACT

設定に ssot の欄が在る時、`speckeeper impact <ID>` は、SSOT の Instance の関係もたどって影響する項目を挙げ、対象と影響する項目の ID（受け入れ条件の ID を含む）を名指す注釈の file と行を、実装か試験かの別とともに出す。ssot.fragments などの役の設定がある時は、check が読む断片と役の行から、その ID に結ばれたコードの断片（役 files と generated の file を含む）と試験の file と最初の行を出し、受け入れ条件を指す試験は、その条件を持つ項目の試験として出す。コードの場所と試験の名前から要求を引く向きは IMPACT-706 で定める。`--format json` の時は、project の設定や scanner のコードが標準出力に書く物を、標準エラーに向ける。

### Acceptance Criteria

- **IMPACT-705-01**: test/cli/check-ssot.test.ts の「impact lists the requirements that depend on the target and where annotations name them」と「impact keeps the relations of an Instance whose ID a spec of a model also has」の試験と、test/cli/impact.test.ts の「FR-018-01 lists the code and the tests of a requirement and of its design items, with ssot.fragments only」「lists each place once when sources read the same annotations」の試験が成功する。 [test]
- **IMPACT-705-02**: test/utils/stdout.test.ts の「is the document alone in %s, and holds the text of the project without it」の試験が、impact で成功する。 [test]

---

## IMPACT-706: impact は、コードの場所と試験の名前からも、紐づく要求を出す

**Derived from**: requirement | **Area**: IMPACT

ssot.fragments などの役の設定が在る時、`speckeeper impact` は、ID のほかに、コードの場所（`<file>:<行>`）と試験の名前を受ける。check が読む断片から、その行を含む一番内側の断片（クラスよりメソッドを先にし、直前のコメントの行を含む。files と generated の file は全体で 1 つ）か、その名前の試験を引き、名指す ID と、設計・細かい決め・受け入れ条件を通して届く要求の全部を、経由した ID とともに出す。その ID から先の影響は、ID を指定した時と同じく --depth と --direction に従って挙げる。

引き当ての順は、ID、コードの場所、試験の名前とする。ID を先にするのは、今までの指定の結果を変えないためである。ID と同じ題名の試験は、場所で指定する。file は今のフォルダからの相対の path と、出力に出る project の根からの path のどちらでもよい。

試験の名前は、一番外の題名か関数の名前（`Class.method` を含む）の全体の一致を先に見る。無い時は、実行の道具が書く形（`外の題名 > 中の題名`）の題名を外から順に見て、最初に当たった 1 つを使い、次に Go の `TestX/case` の関数、最後にクラスや module を省いた名前で引く。同じ名前の試験が 2 つ以上在る時は、全部を出す。

どれにも当たらない時は終了コードを 1 にし、file が無い・check が読まない file である・行がどの断片にも入らない・その名前の試験が無い、の別を示す。役の設定の無い project では、ID だけを受ける。

### Acceptance Criteria

- **IMPACT-706-01**: test/cli/impact-code.test.ts の「FR-018-02 lists the requirements of the block at %s」「takes a path relative to the current directory, and the path from the root that the outputs write」「follows the relations from the items of the block, as deep and in the direction that is asked for」「writes the block and its requirements in the text, and a label that is no ID in the diagram」の試験が成功する。 [test]
- **IMPACT-706-02**: test/cli/impact-code.test.ts の「lists the requirements of the tests of the name %s」「takes an ID before the name of a test, and keeps what it gives for an ID」の試験が成功する。 [test]
- **IMPACT-706-03**: test/cli/impact-code.test.ts の「says why a target is not found」「gives the message of an ID only, as before, in a project whose code is not read by fragments」の試験が成功する。 [test]

---

## LINT-403: lint は、結果を text・json・github の形で出す

**Derived from**: record | **Area**: LINT

`lint --format json` は、件数と全部の結果を 1 つの JSON の文書で、pipe に大きな結果を書く時も途中で切らずに出す。`--format github` は、1 件を 1 行の workflow command にし、文と ID の `%`・CR・LF を escape する。`--format json` の時は、project の設定やモデルのコードが標準出力に書く物を、標準エラーに向ける。

### Acceptance Criteria

- **LINT-403-01**: test/cli/lint.test.ts の「lint --format github writes one workflow command a finding」と、test/cli/config-load.test.ts の「writes the whole -f json report into a pipe when lint fails」の試験が成功する。 [test]
- **LINT-403-02**: test/utils/stdout.test.ts の「is the document alone in %s, and holds the text of the project without it」の試験が、lint で成功する。 [test]

---

## LINT-404: 登録したモデルの spec が 1 件も無い事を知らせる

**Derived from**: record | **Area**: LINT

lint と check は、登録したモデルのどれにも spec が無い時、その事を stderr に知らせる。失敗にも警告の数にも入れず、check は source の検査を続ける。

### Acceptance Criteria

- **LINT-404-01**: test/cli/verification.test.ts の「a project whose registered models have no spec」の試験が成功する。 [test]

---

## LLM-1105: LLM の command は、設定と入力の誤りを終了コード 2 で終える

**Derived from**: record | **Area**: LLM

LLM の command は、無い設定の file・読めない設定・spec に無い ID を、LLM を呼ぶ前に終了コード 2 で終える。

### Acceptance Criteria

- **LLM-1105-01**: test/cli/llm-commands.test.ts の「the LLM commands end a configuration error with the exit 2 the contract declares」と「rejects a spec ID no spec has with the input-error exit 2 and names it」の試験が成功する。 [test]

---

## LLM-1106: 入力の全部が prompt に在る LLM の command は、道具を渡さない

**Derived from**: record | **Area**: LLM

audit-requirements・propose-acceptance-criteria・explain-impact は LLM に道具を渡さず、外部の成果物を読む propose-trace-links だけが Read・Glob・Grep を渡す。

### Acceptance Criteria

- **LLM-1106-01**: test/cli/llm-commands.test.ts の「a task whose input is all in its prompt gets no tool」の試験が成功する。 [test]

---

## SSOT-1301: speckeeper 自身の設計を、ssot-contracts で検査する

**Derived from**: requirement | **Area**: SSOT

この repository の要求と設計は ssot/ の Contract と Instance で書き、`ssot validate` が error なしで終わり、`ssot generate --check` が差分なしで終わる。Instance の file は全部 binding に結び、文書に出すモデルの一覧は Contract の定める内容と一致させる。Instance に入れた誤りは、記録した違反のとおりに報告される。

### Acceptance Criteria

- **SSOT-1301-01**: test/ssot/ssot-contracts.test.ts の試験が成功する。 [test]
- **SSOT-1301-02**: test/ssot/ssot-baseline.test.ts の試験が成功する。 [test]

---

## SSOT-1302: この repository の設計の、機械が読む形を specs/ に生成して package に含める

**Derived from**: record | **Area**: SSOT

この repository の要求と設計の機械が読む形（全部の項目と関係の図の specs/index.json と、エンティティごとの JSON Schema の specs/schemas/entities/<ID>.json）を、SSOT の Instance から `ssot generate` で書き、package に含める。`ssot generate --check` は、Instance と合わない file を失敗にする。

### Acceptance Criteria

- **SSOT-1302-01**: test/ssot/ssot-contracts.test.ts の「the files ssot-contracts generate writes are up to date」の試験が成功する。 [test]
- **SSOT-1302-02**: test/design/package.test.ts の「the machine-readable design in the packed package」の試験が成功する。 [test]

---

## TRACE-20: 要求がユースケースを名指すことを、設定で求める

**Derived from**: implementation | **Area**: TRACE

ssot の requireUsecase が true の時、satisfiesTargets にユースケースを 1 件も持たず、derived（目的から来ない要求の印）も true でない要求を、要求の ID と file を挙げて check の失敗にする。ユースケースを名指さず derived が true の要求に derivedRationale（その訳）が無いか空白だけの時も、失敗にする。ユースケースを名指す要求には、derived を書いても訳を求めない（目的がその訳になる）。ユースケースを名指す要求の数と、名指さず derived の要求の数と ID を要約に出す。要求が 1 件も無い場合も失敗にする。設定の無い時は、どれも見ない。

### Acceptance Criteria

- **TRACE-20-01**: test/core/ssot-values-docs.test.ts の「3. use cases」の試験が成功する。 [test]
- **TRACE-20-02**: test/core/ssot-requirement-fields.test.ts の「derived, with requireUsecase」で、訳の在る derived の要求が失敗にならずに一覧に出て、ユースケースも derived も無い要求と、ユースケースを名指さず訳の無い derived の要求が失敗になり、ユースケースを名指す derived の要求は訳が無くても失敗にならない。 [test]

---

## TRACE-21: 役の glob は、1 つの file に 1 つの役を与え、何も選ばない glob を失敗にする

**Derived from**: implementation | **Area**: TRACE

ssot の役の glob のうち、2 つの役が選ぶ file（sources と tests の両方が選ぶ file は tests、tests と testSupport の両方が選ぶ file は testSupport とし、この失敗に数えない）、git で管理する file を 1 つも選ばない glob、その一覧から 1 つも file を外さない `!` の glob を check の失敗にする。`!` の glob は、file をその一覧の役からだけ外す。断片と試験が 1 件も無い場合も失敗にする。

### Acceptance Criteria

- **TRACE-21-01**: test/core/ssot-fragments-check.test.ts の「fails for a file that globs of two roles select」「a file of the globs of both sources and tests is a test」「a pattern of ! takes files out of the role of its list」「fails for a glob that selects no tracked file」「fails when the sources have no annotated fragment and no test fragment」の試験が成功する。 [test]

---

## TRACE-22: fragments の無い設定では、annotation の source と試験の結果で要求を照合する

**Derived from**: requirement | **Area**: TRACE

ssot の欄が在り fragments の無い時、check は、annotation の source の注釈を、要求とその受け入れ条件と、要求を満たす設計・細かい決めとその受け入れ条件を通して要求に結び、fragments の在る時と同じ数え方（COVER-9）で、実装の在る要求・試験の在る要求を数える。results が在れば、名前がこれらの ID を挙げる試験の結果も、その要求の結果として照らし、失敗か skip の結果、当たる結果の file が無い事、試験が在って結果の無い要求を失敗にする。どの項目も持たない ID の注釈と、実装か試験の無い要求も失敗にする。受け入れ条件の全部を試験以外で確かめる要求には、試験と結果を求めず、要求自身か受け入れ条件を指す試験だけを、試験の在る要求に数える。ssot の欄が無い時は、注釈の知らない ID を失敗にしない。

### Acceptance Criteria

- **TRACE-22-01**: test/cli/check-ssot.test.ts の check の試験が成功する。 [test]
- **TRACE-22-02**: test/core/ssot-annotations-settings.test.ts の「without fragments, by the annotations of the sources」で、設計と細かい決めを指す注釈が要求の実装と試験に数えられ、設計が在って注釈の無い要求が失敗になり、試験以外で確かめる要求では要求自身を指す試験だけが数えられ、結果の名前の設計・細かい決めの ID も要求の結果になる。 [test]

---

## TRACE-23: ソースコードと分からない file を、要約で種類ごとに数える

**Derived from**: requirement | **Area**: TRACE

ssot の fragments の欄が在る時、git で管理している file のうち、どの役の glob にも docs の glob にも入らず、ソースコードとも（FRAG-1）宣言の単位の無い種類とも分からない物を、check の要約の 1 行に、件数と、拡張子（拡張子の無い file は名前）ごとの件数で出す（多い順、同数は名前の順。例は `Not checked (no known source type)` の後に続く `.json 7, .csv 2, LICENSE 1`）。失敗にはしない。check の --verbose では file の一覧も出す。SSOT 自身の file は数えず、該当の file が無い時は行を出さない。

### Acceptance Criteria

- **TRACE-23-01**: test/core/ssot-fragments-check.test.ts の「the files that nothing tells to be source code」の試験が成功する。 [test]

---

## TRACE-24: SSOT の照合の失敗は、種類ごとに決まった code を持ち、code ごとの見本で必ず見つかる

**Derived from**: requirement | **Area**: TRACE

check の SSOT の照合の失敗は、種類ごとに 1 つの code（群の名前と 3 桁の番号。例は SOURCE-003）を持つ。code・意味・重大度は 1 つの一覧で宣言し、一覧に無い code の失敗と code の無い失敗は型の誤りになる。check は code を、失敗が指す ID の後、文の前に出す。code は版が変わっても同じ種類の失敗を指し、無くした種類の番号を別の種類に使わない。正しい project に 1 か所だけ誤りを入れた見本を code ごとに 1 件以上持ち、毎回の試験で、その code の失敗が 1 件だけ出る事を確かめる。

### Acceptance Criteria

- **TRACE-24-01**: test/core/ssot-issues.test.ts の「writes the code before the message, after the ID that the failure is of」で、ID の在る失敗と無い失敗の行に、ID の後、文の前に code が出る。 [test]
- **TRACE-24-02**: test/core/ssot-issues.test.ts の見本の表（SAMPLES）の全部の行で、その行の code の失敗が 1 件だけ出て、行に書いた避けられない連れのほかの code が出ず、終了コードが 1 になる。誤りを入れない project では、見本が使う 3 通りの設定のどれでも失敗が 0 件になる。 [test]
- **TRACE-24-03**: test/core/ssot-issues.test.ts の「has a sample for each code」で、一覧の code のうち見本の無い物が 0 件になる。 [test]

---

## TRACE-25: 入力を受ける要求に、正常でない入力の受け入れ条件を求める

**Derived from**: requirement | **Area**: TRACE

要求の acceptsInput が true の時、kind が robust の受け入れ条件が 1 件も無ければ、要求の ID と file を挙げて check の失敗にする。設定は要らず、欄が無い要求と false の要求には求めない。どの要求が入力を受けるかは、要求を書く人が決め、check は推し量らない。

### Acceptance Criteria

- **TRACE-25-01**: test/core/ssot-requirement-fields.test.ts の「acceptsInput」で、機能要件・非機能要件・制約のどれでも、robust の条件の無い要求が失敗になり、欄の無い要求と false の要求が失敗にならない。 [test]

---

## TRACE-26: 共通の物を持つのに関係を決めていない要求の組を、手がかりごとに数える

**Derived from**: requirement | **Area**: TRACE

ssot の fragments の欄が在る時、check の要約の 1 行に、共通の物を持つのに関係を決めていない 2 件の要求の組の数を、手がかりごとに別々に出す。手がかりは、その 2 件だけに届くコード（試験でない断片か files の file。3 件以上に届くコードと試験は、共通の組が多すぎて手がかりにならないので使わない）・満たす設計か細かい決めの values の同じ subject・名前と説明と受け入れ条件の文に在る同じ用語（speckeeper.term の用語・英語名・略語・同義語）の 3 つとする。どちらか一方が、もう一方を、種別を問わず関係の欄か excludesTargets に書くか、relationFindings に矛盾か関係なし（none）と書いた時に、決めた物とし、候補から除く。関係なしと決めた組の数も同じ行に出す。関係の張り忘れの候補を示す物で、決めるまで残し、失敗にはしない。check の --verbose では、コードと値の組を、共通の物を 2 つまでと残りの数で一覧に出す。用語は弱い手がかりなので、数だけを出す。

### Acceptance Criteria

- **TRACE-26-01**: test/core/relation-candidates.test.ts で、3 つの手がかりごとに仕込んだ組が別々の数に出て、試験と 3 件以上に届くコードの組が数に出ず、どちらの向きの関係か、矛盾・関係なしの記録の在る組が候補から消え、組が在っても check が失敗しない。 [test]

---

## TRACE-28: 要求どうしの文の矛盾を読んだ結果を記録し、解消の記録が無い間は失敗にする

**Derived from**: requirement | **Area**: TRACE

要求は、ほかの要求との文を読み比べた結果を relationFindings（相手の ID・結果・読んだ内容の注記）に書ける。どちらの要求に書いてもよい。結果は、矛盾（contradiction）か関係なし（none）とする。矛盾に解消の記録（resolution）が無い間、check を、2 件の ID と file と注記を挙げて失敗にする（1 組に 1 回）。同じ組に記録が 2 つ以上在る時は、全部に解消の記録が要る。要求の確認の状態と設定に依らない。解消の記録は矛盾だけに書ける。存在しない要求を相手にした記録は、ssot-contracts validate の失敗にする。矛盾を見つける事と、解消が正しいかの判断は、文を読む者の仕事で、check は文を読まない。

### Rationale

今の関係の欄では書けない。relatedToTargets は関係が在る事だけを示し、relationNotes は種別が決まっていて、説明は自由な文なので、矛盾か・解消したかを機械で読めない。excludesTargets は、同時には成り立たないと決めて宣言する物で、確認前の要求では失敗にならない。矛盾と関係なしは、どちらも 2 件を読んだ結果なので、1 つの欄にまとめる

### Acceptance Criteria

- **TRACE-28-01**: test/core/ssot-contradictions.test.ts で、解消の記録の無い矛盾がどちらに書いても 1 件の失敗になって 2 件の要求と注記を挙げ、解消の記録を付けると消える。 [test]
- **TRACE-28-02**: test/ssot/standard-contracts.test.ts の「the findings of a reader of two requirements」で、矛盾・解消・関係なしの記録が型に合い、存在しない要求を相手にした記録・注記の無い記録・関係なしに付けた解消の記録が失敗になる。 [test]

---

## TRACE-27: Contract と schema の file を、path で名指した時だけ、設計の実装に数える

**Derived from**: requirement | **Area**: TRACE

SSOT 自身の file は役の glob で数えない（TRACE-11）。ただし、ssot の files の行が、contracts の folder の Contract と schema の file の path をそのまま書いた時は、その file をその行の file（言語 file の 1 つの断片）に数え、items の設計の実装とする。glob の記号を使った書き方と、files のほかの役では数えない。Instance の file・ssot.config.yaml・speckeeper の設定は、path を書いても数えない（Instance は約束の側なので、それ自身の実装にしない）。

### Acceptance Criteria

- **TRACE-27-01**: test/core/ssot-fragments-check.test.ts の「a Contract as the implementation of what it promises」で、path で名指した Contract と schema の file だけが行の file に数えられ、glob・ほかの役・Instance の file・設定の file では何も選ばない glob の失敗になる。 [test]

---

## TYPE-12: 要求・ユースケース・用語は、意味を持つ欄だけを必須にする

**Derived from**: implementation | **Area**: TYPE

ユースケースは name・description・actor・mainFlow、用語は term・definition・category だけを、id と level に加えて必須とし、ほかの欄は省ける。level は binding の compose の defaults で省ける。要求の受け入れ条件は、kind（normal・robust）を任意の欄に、verificationMethod（analysis を含む一覧）を持ち、要求は derived と derivedRationale を任意の欄に持つ。一覧に無い値と、欠けた必須の欄を ssot-contracts validate の失敗にする。

### Acceptance Criteria

- **TYPE-12-01**: test/ssot/standard-contracts.test.ts の「the optional fields of a requirement」と「a use case and a term need only their meaningful fields」の試験が成功する。 [test]

---

## COMMON-114: 共通の語彙の型を公開する（優先度とリンクは schema も）

**Derived from**: implementation | **Area**: COMMON

優先度（must・should・could・wont）と、ほかの要素へのリンク（種別・ID・表示名）は型と schema を、検査の結果（重大度・code・文・ID・候補）と、種類ごとのモデルの一覧は型だけを、package の入口から公開する。



---

## LINT-405: TypeScript で書いた spec を、モデルの schema で検査する

**Derived from**: record | **Area**: LINT

lint は、TypeScript で書いた spec がモデルの schema に合わない時、規則 schema の error にし、その spec をモデルの lintRules に渡さない。規則が見る data は、書いたままの物で、schema の変換の結果ではない。YAML と JSON の spec は、読み込む時に検査する。



---

## CONFIG-4: 利用者の TypeScript を、事前の build なしに読む

**Derived from**: record | **Area**: CONFIG

命令は、利用者の speckeeper.config.ts と、そこから読む設計の TypeScript を、事前の build なしに ES module として読む。利用者の package.json の type の欄に依らず、`import { defineConfig } from 'speckeeper'` が解決する。読む仕組みは、利用者の module を読む命令が動く時にだけ登録し、ssot の命令では登録しない。



---

## LLM-1107: agents は、解決した agent の定義を出力する

**Derived from**: record | **Area**: LLM

`speckeeper agents` は、LLM の命令が使う agent・task・handoff の解決済みの定義を、--format の形（yaml か json。既定は yaml）で標準出力に書く。



---

## BUILD-303: 製品が動かす検査と雛形を、契約から事前に生成する

**Derived from**: record | **Area**: BUILD

lint の共通の検査（contracts/ の Contract）と、scaffold が書く file の雛形（renderers/scaffold/ の Renderer Contract）は、`npm run ssot:generate` で src/ssot/generated と src/scaffold/generated に生成して package に含め、動かす時に Contract を解釈しない。`npm run ssot:check` は、生成物が Contract と合わない時に失敗にする。契約に書けない処理（入出力と外部の命令、外部の処理系の呼び出し、再帰と収束するまでの反復、型が実行時まで決まらない値の走査、実行時の値に対する正規表現、契約の言語で計算量が悪くなる処理、契約の言語に語彙の無い処理）だけを TypeScript に置く。

### Acceptance Criteria

- **BUILD-303-01**: npm run ssot:check が差分なしで終わる。 [demo]

---

## BUILD-304: 内容の変わった file だけを書き、作成・更新・変更なしを数える

**Derived from**: implementation | **Area**: BUILD

生成する file は、folder が無ければ作り、同じ内容の file が在る時は書かない。書いた結果を、作成・更新・変更なしの別と、その件数で返す。



---

## DEPLOYABILITY-012: 版の番号は、package.json の version だけから取る

**Derived from**: record | **Area**: DEPLOYABILITY

--version・init が書く package.json の依存の版・insights の sourceVersion は、package.json の version を build の時に埋め込んだ値を使い、置いた場所に依らず同じ版を示す。



---

## DEPLOYABILITY-013: 依存の脆弱性の更新が、新しい脆弱性を入れない事を確かめる

**Derived from**: implementation | **Area**: DEPLOYABILITY

依存の更新の workflow は、repository の全部の lockfile の脆弱性を、更新の前と後で advisory の ID と lockfile の組で比べ、更新で増えた物が在れば失敗にし、残る物を一覧にする。



---

## PORTABILITY-004: path の pattern を、1 つの規則で file に展開する

**Derived from**: record | **Area**: PORTABILITY

設定・spec・呼び出し元の path の pattern（`*`・`?`・`[…]`・`**`・`{a,b}`）を、1 つの規則で file と folder に展開し、`/` 区切りの path を並べて返す。中身を読む呼び出し（sources の paths、ssot の results、試験の file の検索）では、当たった folder を除く。file が 1 つも残らない pattern は、file の無い pattern として扱う。`.` で始まる名前は、pattern がその名前で `.` から始まる時だけ当たる。大文字と小文字は macOS と Windows で区別しない。拡張の glob（`@(…)` など）・`{1..3}`・`\` の escape は、文字のまま比べずに誤りにする。

### Acceptance Criteria

- **PORTABILITY-004-01**: test/cli/check-sources.test.ts の「a pattern of sources that also names folders」で、file と folder の両方に当たる pattern が folder を除いて成功し、folder だけに当たる pattern が失敗になる。 [test]

---

## TESTABILITY-018: ソースを eslint の規則で検査する

**Derived from**: record | **Area**: TESTABILITY

ソース・試験・設定の TypeScript と JavaScript を、eslint と typescript-eslint の推奨の規則で検査し（`npm run lint`）、生成物・build の出力・script は対象から外す。

### Acceptance Criteria

- **TESTABILITY-018-01**: npm run lint が失敗なしで終わる。 [demo]

---

## DOCS-14: 差し込んだ SSOT の文が、SSOT の今の文と違う md を失敗にする

**Derived from**: requirement | **Area**: DOCS

ssot の docs の md の、部品 ssot_text の印の塊の中の文が、SSOT の今の文（部品が書く文。DOCS-1）と違う時、check を、md と行と項目の ID を挙げて失敗にする。印の ID を持つ Instance が無い時と、欄が無いか文でない時も、その理由を挙げて失敗にする。部品が書く文を決める所は、部品と検査で 1 つにする。改行の種類と、終わりの印の前の字下げの違いは見ない。設定の SSOT でない root の印と、front matter の変数を属性に使う印は見ない。ほかの部品の中身は照らさない（embedoc build の差分で見る）。

### Rationale

embedoc に照らすだけの命令は無く、build --dry-run は project の部品のコードを全部動かす。部品 ssot_text の文は speckeeper が決めているので、読み込み済みの md と SSOT を比べれば足りる

### Acceptance Criteria

- **DOCS-14-01**: test/core/ssot-values-docs.test.ts の「the text of a ssot_text block beside the one of the SSOT」で、古い文・足した文・空の塊・別の欄の文が md と行と ID を挙げた失敗になり、今の文の塊は書き方に依らず失敗にならない。 [test]

---

## DOCS-9: 生成した SSOT の節を、embedoc で文書に差し込む

**Derived from**: record | **Area**: DOCS

embedoc の部品 ssot_output は、ssot-contracts generate が書いた file（ssot/generated/）の中身を、文書の印の中にそのまま書く。file を指定しない場合と、file が無い場合は embedoc の build を失敗にする。



---

## DOCS-10: file の行の範囲を、embedoc で文書に差し込む

**Derived from**: implementation | **Area**: DOCS

embedoc の部品 code_snippet は、file の start 行から end 行までを、拡張子で決まる言語の code block にして文書の印の中に書く。題と、出どころの file と行の範囲を添えられる。file が無い場合は embedoc の build を失敗にする。



---

## DOCS-11: 命令の表を、命令の仕様から生成して文書に差し込む

**Derived from**: requirement | **Area**: DOCS

embedoc の部品 command_table は、`ids` に並べた命令（speckeeper.cli-command の Instance）の使い方（命令と引数）と説明を、部品 command_exit_codes は、1 つの命令の終了コードと意味を、ssot/instances/cli-command.yaml から読んで文書の印の中に表で書く。ID を持つ命令が無い場合は embedoc の build を失敗にする。

### Acceptance Criteria

- **DOCS-11-01**: test/docs/embeds.test.ts の「the commands from their specifications」の試験が成功する。 [test]

---

## DOCS-12: 文書に出す項目の並びと組は契約の操作が決め、雛形は文章の組み立てだけをする

**Derived from**: record | **Area**: DOCS

SSOT から生成する文書（docs/design・ssot/generated）の項目の並び・組・対象の選び方は、仕様全体の Contract（speckeeper.design）の操作が決める。雛形（ssot/renderers の Handlebars）は、見出し・箇条書き・表の罫線などの文章の組み立てだけを行い、どの項目がどの節に入るかなどの規則を持たない。

### Acceptance Criteria

- **DOCS-12-01**: test/ssot/ssot-contracts.test.ts の「the templates of the documents hold no rule」の試験で、ssot.config.yaml の generate の全部の行が Contract の操作の値を入力に取り、雛形の式が値の差し込みと each・if・unless だけで、比べる値と項目の ID を持たない。 [test]

---

## DOCS-13: 章の間の区切り線を、embedoc の部品で書く

**Derived from**: implementation | **Area**: DOCS

embedoc の部品 thematic_break は、文書の印の中に、章の間の区切り線（`---`）の 1 行だけを書く。引数を取らず、SSOT の項目と file を読まない。

### Acceptance Criteria

- **DOCS-13-01**: test/docs/embeds.test.ts の「the rule between two chapters」の試験で、部品の出力が区切り線の 1 行だけである。 [test]