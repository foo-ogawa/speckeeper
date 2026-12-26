# Flow

```mermaid
flowchart TD
    FR[Functional Requirement]
    API[API Specification]
    TEST[Test Code]
    DOC[Manual]

    API -->|implements| FR
    TEST -->|verifiedBy| FR
    FR -->|unknownRelation| DOC

    classDef speckeeper fill:#e1f5fe
    class FR,API,TEST speckeeper
```
