```
├── ssot/  # YAML specifications and their Contracts (source of truth) = upstream SSOT
│   ├── instances/  # Specifications (one file for each model)
│   │   ├── functional-requirement.yaml  # Functional requirements
│   │   ├── nonfunctional-requirement.yaml  # Non-functional requirements
│   │   ├── constraint.yaml  # Constraints
│   │   ├── design-item.yaml  # Design items
│   │   ├── usecase.yaml  # Use cases
│   │   ├── actor.yaml  # Actors
│   │   ├── actor-component.yaml  # Actors in the architecture
│   │   ├── external-system.yaml  # External systems
│   │   ├── container.yaml  # Containers
│   │   ├── boundary.yaml  # System boundaries
│   │   ├── layer.yaml  # Architecture layers
│   │   ├── relation.yaml  # Relations between components
│   │   ├── entity.yaml  # Concept model (entities)
│   │   ├── term.yaml  # Glossary
│   │   ├── artifact.yaml  # Artifacts
│   │   ├── directory-entry.yaml  # Directory structure
│   │   ├── cli-command.yaml  # CLI command specifications
│   │   ├── test-ref.yaml  # Test definitions and requirement linkage
│   │   └── explanation.yaml  # Texts of the documents
│   ├── contracts/  # Contracts of the models (schemas, relations, checks)
│   ├── standard/  # Contracts that the package ships
│   ├── renderers/  # Renderer Contracts and templates of the generated documents
│   ├── models/  # The whole design and the list of the models
│   ├── behaviors/  # Behaviors generated from the Contracts
│   └── generated/  # Generated sections that embedoc puts into docs/
├── docs/  # Human-readable documents (generated; embedoc updates marker sections)
│   ├── framework_requirements_spec.md  # Framework requirements specification (sections auto-updated via embedoc)
│   ├── model-guide.md  # Model definition guide
│   ├── model_entity_catalog.md  # Model and entity catalog
│   ├── scaffold-mermaid-spec.md  # Mermaid-driven model scaffolding specification
│   ├── cli-reference.md  # CLI reference (generated from cli-contract.yaml)
│   ├── directory-entries.md  # Directory structure
│   └── design/  # Per-model specification documents
├── specs/  # Machine-readable artifacts (JSON Schema for consistency checking)
│   ├── schemas/  # JSON Schema
│   │   └── entities/  # What the exporter of the entity model writes, for example a JSON Schema (E-001.json, etc.)
│   └── index.json  # Aggregated data (reference graph for all models)
└── src/  # Application implementation code (not managed by speckeeper)
```