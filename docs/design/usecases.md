# Use Cases

| ID | Name | Actor |
|----|------|-------|
| UC-001 | Define Requirements | UC-ACTOR-001 |
| UC-002 | Define Architecture | UC-ACTOR-002 |
| UC-004 | Define Concept Model | UC-ACTOR-002 |
| UC-006 | Check External SSOT Consistency | UC-ACTOR-003 |
| UC-010 | Check Design Consistency | UC-ACTOR-SYS-001 |
| UC-011 | Detect Drift | UC-ACTOR-SYS-001 |
| UC-012 | Check Contract Consistency | UC-ACTOR-SYS-001 |
| UC-013 | 変更で生じた食い違いと、作り残し・確かめ残しを、出荷の前に見つける | UC-ACTOR-003 |
| UC-014 | 作った者と別の者が確かめた事を、後から第三者に示す | UC-ACTOR-005 |
| UC-015 | 文書を読む人に、今の仕様と同じ内容を渡す | UC-ACTOR-001 |

---

## UC-001: Define Requirements

**Actor**: UC-ACTOR-001

### Main Flow

1. Requirements engineer creates or edits design/requirements.ts
2. IDE displays type completion and validation errors
3. Define requirements using DSL
4. DSL builder validates input
5. Run speckeeper build
6. Markdown is generated in docs/requirements/
7. Run speckeeper lint
8. Requirement consistency is verified

---

## UC-002: Define Architecture

**Actor**: UC-ACTOR-002

### Main Flow

1. Create or edit design/architecture.ts
2. IDE displays type completion
3. Define components and relationships
4. DSL builder validates input
5. Run speckeeper build
6. Mermaid C4 diagram is generated in docs/architecture/
7. Run speckeeper lint
8. Layer violations, boundary crossings, etc. are verified

---

## UC-004: Define Concept Model

**Actor**: UC-ACTOR-002

### Main Flow

1. Create or edit design/concept-model.ts
2. IDE displays type completion
3. Define entities and relations
4. Run speckeeper build
5. Mermaid ER diagram is generated in docs/data-model/
6. Common vocabulary JSON is generated in specs/schemas/

---

## UC-006: Check External SSOT Consistency

**Actor**: UC-ACTOR-003

### Main Flow

1. Run speckeeper check
2. Load OpenAPI/DDL files
3. Verify requirement-external SSOT consistency
4. Display verification results

---

## UC-010: Check Design Consistency

**Actor**: UC-ACTOR-SYS-001

### Main Flow

1. Run speckeeper lint
2. Verify ID uniqueness
3. Verify reference integrity
4. Verify layer dependency direction
5. Display verification results to stdout

---

## UC-011: Detect Drift

**Actor**: UC-ACTOR-SYS-001

### Main Flow

1. Run speckeeper drift
2. Regenerate artifacts from TS models
3. Compare existing artifacts with regenerated artifacts
4. Report if differences exist

---

## UC-012: Check Contract Consistency

**Actor**: UC-ACTOR-SYS-001

### Main Flow

1. Run speckeeper check with the contract definitions configured as sources
2. Compare implementation and contract definition
3. Report if violations exist

---

## UC-013: 変更で生じた食い違いと、作り残し・確かめ残しを、出荷の前に見つける

**Actor**: UC-ACTOR-003

### Main Flow

1. 開発者が、要求・コード・試験のどれかを変える
2. 開発者か CI が検査を実行する
3. 食い違う箇所、見直しの要る箇所、コードか試験の無い要求、要求に紐づかないコードを、位置と ID で示す
4. 開発者が、示された箇所を直すか見直し、もう一度検査を実行する

---

## UC-014: 作った者と別の者が確かめた事を、後から第三者に示す

**Actor**: UC-ACTOR-005

### Main Flow

1. 作った者とは別の者が、変更の内容を確かめ、結果を記録する
2. 品質に責任を持つ人か CI が検査を実行する
3. 確かめた記録の無い内容、記録の後に変わった内容、作った者が自分で確かめた内容を示す（この版には、この検査が無い）
4. 品質に責任を持つ人が、残った記録を、確かめた事の説明に使う

---

## UC-015: 文書を読む人に、今の仕様と同じ内容を渡す

**Actor**: UC-ACTOR-001

### Main Flow

1. 文書を保守する人が、SSOT の項目の文を直す
2. 文書を保守する人が、文書を作り直す
3. 項目を差し込んだ文書の全部が、直した文になる

---