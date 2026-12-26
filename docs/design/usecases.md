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
| UC-013 | Find mismatches caused by a change, and what is still not implemented or not verified, before release | UC-ACTOR-003 |
| UC-014 | Show a third party later that someone other than the author verified the work | UC-ACTOR-005 |
| UC-015 | Give the readers of the documents the same content as the current specifications | UC-ACTOR-001 |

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
6. The documents of the exporters of the models are generated in docs/
7. Run speckeeper lint
8. References, the levels of the relations, etc. are verified

---

## UC-004: Define Concept Model

**Actor**: UC-ACTOR-002

### Main Flow

1. Create or edit design/concept-model.ts
2. IDE displays type completion
3. Define entities and relations
4. Run speckeeper build
5. The documents of the exporters of the models are generated in docs/
6. The JSON of the exporters of the models is generated in specs/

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
4. Verify the levels of the relations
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

## UC-013: Find mismatches caused by a change, and what is still not implemented or not verified, before release

**Actor**: UC-ACTOR-003

### Main Flow

1. A developer changes a requirement, code or a test
2. A developer or CI runs the check
3. Shows, with their positions and IDs, the places that do not match, the places that need a review, the requirements without code or without a test, and the code that is linked to no requirement
4. The developer fixes or reviews the places shown, and runs the check again

---

## UC-014: Show a third party later that someone other than the author verified the work

**Actor**: UC-ACTOR-005

### Main Flow

1. A party other than the author verifies the content of the change and records the result
2. A person responsible for quality or CI runs the check
3. Shows the content without a record of verification, the content that changed after it was recorded, and the content that its author verified (this version does not have this check)
4. The person responsible for quality uses the remaining records to explain that the content was verified

---

## UC-015: Give the readers of the documents the same content as the current specifications

**Actor**: UC-ACTOR-001

### Main Flow

1. A person who maintains the documents fixes the text of an item of the SSOT
2. A person who maintains the documents generates the documents again
3. All the documents that embed the item have the fixed text

---