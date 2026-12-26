# Components

| ID | Name | Type | Description |
|----|------|------|-------------|
| EXT-001 | OpenAPI Specification | system | External SSOT managing API specifications. speckeeper references via APIRef |
| EXT-002 | Database Schema | system | External SSOT managing DB definitions via DDL/Prisma. speckeeper references via TableRef and reads the DDL |
| EXT-003 | Infrastructure as Code | system | IaC definitions like Terraform/CloudFormation. speckeeper references via IaCRef and does not read their content |
| EXT-004 | GitHub/GitLab | system | Repository managing source code and documentation |

---

## EXT-001: OpenAPI Specification

**Type**: system

External SSOT managing API specifications. speckeeper references via APIRef

---

## EXT-002: Database Schema

**Type**: system

External SSOT managing DB definitions via DDL/Prisma. speckeeper references via TableRef and reads the DDL

---

## EXT-003: Infrastructure as Code

**Type**: system

IaC definitions like Terraform/CloudFormation. speckeeper references via IaCRef and does not read their content

---

## EXT-004: GitHub/GitLab

**Type**: system

Repository managing source code and documentation

---
