# The outputs of the commands that the README shows

The test runs each command in the project of `quick-start` or `validation` and compares the output with the region.

# #region lint
```bash
$ npx speckeeper lint

speckeeper lint

  Design: design/

  Loaded: 3 models

  Running lint checks...

  ✓ No issues found
```
# #endregion

# #region check
```bash
$ npx speckeeper check

speckeeper check

  Design: design/
  Type:   all


  ⚠ [UC-001] Spec ID "UC-001" not found in any configured source

  Summary: 0 errors, 1 warnings
```
# #endregion

# #region coverage
```bash
$ npx speckeeper check --coverage

speckeeper check

  Design: design/
  Type:   all


  ✓ All checks passed

  Coverage checks...

  Transitive coverage (via satisfies)
  ─────────────────────────────────────
  Total:     3
  Covered:   3  (2 direct + 1 transitive)
  Uncovered: 0
  Coverage:  100%

  ─────────────────────────────────────
  ✓ All coverage checks passed (≥80%)
```
# #endregion

# #region impact
```bash
$ npx speckeeper impact FR-001

speckeeper impact

  Target:    FR-001
  Depth:     3
  Direction: both

  Analyzing impact...

  Direct impact (1):
    → UC-001 (usecase)

  Total: 1 impacted elements
```
# #endregion

# #region verification
```bash
$ npx speckeeper check

  Coverage mode: results (a test counts when its results all passed)
  Coverage of design items: ts 1/2 (verified without a test: DS-3), go 1/1, rust 1/1
  Verification of design items: by a test with a passed result 2 (DS-1, DS-2), otherwise with a record 1 (DS-3); not yet: with a failed or skipped result 0, with a test and no result 0, without a test 0, without a record 0
```
# #endregion

# #region diagram
```mermaid
flowchart LR
  COMP-WEB["Web app"]
  COMP-API["Order API"]
  COMP-WEB -->|dependsOn| COMP-API
```
# #endregion
