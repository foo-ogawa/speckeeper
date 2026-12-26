# Branches

```mermaid
flowchart LR
    subgraph L0
        BIZ[Business "Goal" \ <a & b> {{name}}]
        BIZ --> GOAL
    end
    subgraph requirement
        FR[Functional */ Requirement]
        FR -->|refines| BIZ
        NFR --> FR
    end
    subgraph design
        CMP[Component]
        DM[データモデル's {x}]
        CMP -->|implements| SVC
        DM -->|uses| CMP
    end
    subgraph implementation
        API[API */ Spec]
        DB
        SVC[SVC]
        IMPL[Implementation Note]
    end

    FR -->|implements| API
    NFR -->|implements| DB
    NFR -->|verifiedBy| E2E[E2E */ Test]
    req_x -->|verifiedBy| UT
    acc -->|satisfies| FR
    requirement -->|relatedTo| acc

    classDef speckeeper fill:#e1f5fe
    class BIZ,GOAL,FR,NFR,CMP,DM,acc,req_x,requirement,IMPL speckeeper
    class FR,NFR,req_x requirement
    class acc acceptance-test
    class CMP system_component
```
