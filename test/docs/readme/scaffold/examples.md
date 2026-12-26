# The examples of the input specification of scaffold

`test/docs/scaffold-spec.test.ts` runs `speckeeper scaffold` on this file, whose one Mermaid block is the region `complete-example`, and reads each other region as lines of a flowchart.

# #region node-declaration
```
AT -->|refines| FR[Functional Requirement]   %% FR label defined here
FR -->|satisfies| SR[System Requirement]     %% FR already defined, label ignored
```
# #endregion

# #region subgraphs
```
subgraph L0[Domain]
  TERM[Term]
  CDM[Conceptual Data Model]
end

subgraph L1[Requirements]
  SR[System Requirement]
  FR[Functional Requirement]
  NFR[Non-Functional Requirement]
  UC[Use Case]
end

subgraph L2[Design]
  LDM[Logical Data Model]
  AT[Acceptance Test]
end
```
# #endregion

# #region managed-nodes
```
classDef speckeeper fill:#2563EB,stroke:#1D4ED8,color:#fff,stroke-width:2px
class TERM,SR,FR,NFR,CDM,UC,LDM,AT speckeeper
```
# #endregion

# #region artifact-classes
```
class FR,NFR requirement
class TERM term
class CDM,LDM entity
class SR systemRequirement
class UC useCase
class AT acceptanceTest
```
# #endregion

# #region external-classes
```
class API openapi
class DDL sqlschema
class UT,IT,E2ET test
```
# #endregion

# #region complete-example
```mermaid
flowchart TB
  subgraph L0[Domain]
    TERM[Term]
    CDM[Conceptual Data Model]
  end

  subgraph L1[Requirements]
    SR[System Requirement]
    FR[Functional Requirement]
    NFR[Non-Functional Requirement]
    UC[Use Case]
  end

  subgraph L2[Design]
    LDM[Logical Data Model]
    AT[Acceptance Test]
  end

  TERM <-->|relatedTo| SR
  TERM <-->|relatedTo| CDM
  FR -->|satisfies| SR
  NFR -->|satisfies| SR
  FR -->|satisfies| UC
  FR <-->|relatedTo| CDM
  UC -->|uses| CDM

  CDM -->|traces| LDM
  AT -->|refines| FR
  AT -->|refines| UC
  AT -->|refines| NFR

  UC -->|implements| API[API Spec]
  LDM -->|implements| DDL[DDL]
  FR -->|verifiedBy| UT[Unit Test]
  AT -->|verifiedBy| E2ET[E2E Test]

  DDL -->|generate| DBS[schema.sql]
  UT -->|verifies| API

  classDef speckeeper fill:#2563EB,stroke:#1D4ED8,color:#fff,stroke-width:2px
  class TERM,SR,FR,NFR,CDM,UC,LDM,AT speckeeper

  class TERM term
  class CDM,LDM entity
  class SR systemRequirement
  class FR,NFR requirement
  class UC useCase
  class AT acceptanceTest

  class API openapi
  class DDL sqlschema
  class UT,E2ET test
```
# #endregion
