# Model Entity Catalog

<!--@embedoc:ssot_text id="CATALOG-101"-->
Created: 2026-02-03  
Version: 0.5
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 1. Overview

<!--@embedoc:ssot_text id="CATALOG-102"-->
This document is a catalog of models defined in speckeeper and registered in the framework.
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 2. Registered Models

<!--@embedoc:ssot_text id="CATALOG-103"-->
Models defined as Contracts in `ssot/contracts/` and `ssot/standard/`:
<!--@embedoc:end-->

<!--@embedoc:ssot_output file="ssot/generated/models-full-table.md"-->
| Model ID | Name | Level | Lint | Export | External SSOT | Coverage | Description |
|----------|------|-------|------|--------|---------------|----------|-------------|
| `usecase` | UseCase | L0 | ✅ | ✅ | - | - | Defines use cases (business flows) |
| `actor` | Actor | L0 | ✅ | ✅ | - | - | Defines actors |
| `term` | Term | L0 | ✅ | ✅ | - | - | Defines terms (glossary) |
| `functional-requirement` | Functional Requirement | L1 | ✅ | ✅ | - | ✅ | Defines functional requirements |
| `nonfunctional-requirement` | Non-Functional Requirement | L1 | ✅ | ✅ | - | - | Defines non-functional requirements (quality attributes) |
| `constraint` | Constraint | L1 | ✅ | ✅ | - | - | Defines constraints |
| `entity` | Entity | L2 | ✅ | ✅ | - | ✅ | Defines conceptual entities (domain model) |
| `actor-component` | Actor (Architecture) | L2 | ✅ | ✅ | - | - | Defines actors (people) in the architecture |
| `external-system` | External System | L2 | ✅ | ✅ | - | - | Defines external systems |
| `container` | Container | L2 | ✅ | ✅ | - | ✅ | Defines containers (deployable units) |
| `boundary` | Boundary | L2 | ❌ | ❌ | - | - | Defines system boundaries (context) |
| `layer` | Layer | L2 | ❌ | ❌ | - | - | Defines architecture layers |
| `relation` | Relation | L2 | ✅ | ❌ | - | - | Defines relations between components |
| `artifact` | Artifact | L3 | ✅ | ✅ | - | - | Defines artifacts (docs/, specs/) |
| `directory-entry` | DirectoryEntry | L3 | ✅ | ✅ | - | - | Defines directory structure |
| `cli-command` | CLICommand | L3 | ✅ | ✅ | ✅  | - | Defines CLI command specifications |
| `test-ref` | TestRef | L3 | ✅ | ✅ | ✅ Test Code | ✅ | Test reference (association between test code and requirements) |
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 3. SSOT Types

<!--@embedoc:ssot_text id="CATALOG-104"-->
Each entity has a clear SSOT (Single Source of Truth) type indicating where it should be managed.

| SSOT Type | Description | Example |
|---------|------|-----|
| **TS-SSOT** | Managed in this framework's TypeScript models | Requirements, concept model, screen specs |
| **External SSOT** | Managed directly in existing tools/formats. TS only references them | OpenAPI, DDL, IaC |
| **TS-Ref** | TS holds only reference information (ID, path, etc.) and links to external SSOT | APIRef, TableRef |
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 4. Model Levels

<!--@embedoc:ssot_text id="CATALOG-105"-->
Models are classified by abstraction level:

| Level | Name | Description | Examples |
|-------|------|-------------|----------|
| L0 | Business + Domain | Why / Problem space - Goals, business flows, actors, terms, business rules | UseCase, Actor, Term |
| L1 | Requirements | What - Functional/non-functional requirements, constraints, acceptance criteria | Requirement |
| L2 | Design | How (approach) - Architecture, component decomposition, domain model, main sequences | Component, Entity, Layer, Boundary |
| L3 | Detailed Design / Implementation | How to build - Screen/API/DB definitions, external SSOT references | Artifact, DirectoryEntry, CLICommand, TestRef |

---

End of document
<!--@embedoc:end-->
