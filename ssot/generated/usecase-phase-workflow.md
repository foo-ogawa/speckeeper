1. **REQ**
   - **UC-001** Define Requirements: Requirements engineer defines requirements using TypeScript DSL

2. **HLD**
   - **UC-002** Define Architecture: Design engineer defines components, boundaries, and layers

3. **LLD**
   - **UC-004** Define Concept Model: Design engineer defines entities, relations, and business rules

4. **IMPL**
   - **UC-006** Check External SSOT Consistency: Implementation engineer verifies consistency between TS models and external SSOT (OpenAPI/DDL)

5. **CI**
   - **UC-010** Check Design Consistency: CI/CD system verifies model consistency
   - **UC-011** Detect Drift: CI/CD system detects manual edits to generated artifacts
   - **UC-012** Check Contract Consistency: CI/CD system verifies consistency between implementation and contract
