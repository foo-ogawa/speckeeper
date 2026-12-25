### 9.1 Execution Time

**PERFORMANCE-001: Command Execution Time**

lint/build/drift within 1 minute for typical requirement scale (~500 items), check within 2 minutes (depends on file count)

- lint/build/drift within 60 seconds for 500 requirements scale
- check within 120 seconds for 1000 files scale
- build within 5 seconds for 1000 requirements, 100 entities, 50 screens

### 9.2 Portability

**PORTABILITY-002: Node.js Compatibility**

Works on Node.js (LTS)

- Verified on Node.js 22 LTS
- Verified on Node.js 24 LTS

**PORTABILITY-003: Multi-OS Support**

Avoid OS dependencies and work on Linux/macOS

- Verified on Linux (Ubuntu)
- Verified on macOS
- Eliminate OS-dependent code such as path separators

### 9.3 Modifiability (Extensibility)

**EXTENSIBILITY-004: User-defined Models**

Users can define custom models by inheriting from Model base class

- Can define new models by inheriting from Model base class
- Can define model-specific schema, lint rules, and renderers
- Models registered in speckeeper.config.ts become targets of lint/build/check

**EXTENSIBILITY-005: Input Format Diversity**

Allow YAML/JSON input to lower participation barriers for non-developers

- Support TypeScript DSL input
- Support YAML format input
- Support JSON format input

**EXTENSIBILITY-006: Rule Extensibility**

Allow adding lint and check rules via plugin mechanism

- Custom lint rules can be added
- Custom check rules (external SSOT verification) can be added
- Rules are defined under Model._models/

### 9.4 Transparency

**TRANSPARENCY-007: Error Message Clarity**

Output errors showing requirement ID, file, and field name, providing messages that clearly show "why it failed"

- Errors include requirement ID/specification ID
- Errors include file path and line number (when possible)
- Errors include problematic field name
- Provide hints for fixes

### 9.5 Compatibility

**COMPATIBILITY-008: TypeScript Compatibility**

Type checking passes on TypeScript 5.0+

- Compiles successfully on TypeScript 5.0
- No type errors in strict mode

**COMPATIBILITY-009: ESM Support**

Provided in ES Modules format

- Can be imported via import statement
- Tree-shaking works

### 9.6 Deployability

**DEPLOYABILITY-010: npm Distribution**

Can be distributed as npm package

- Can publish package via npm publish
- Can install via npm install speckeeper

