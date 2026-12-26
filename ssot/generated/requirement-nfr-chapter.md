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

**PORTABILITY-004: The patterns of paths are expanded into files by one set of rules**

A pattern of paths of the config, of a spec or of a caller (`*`, `?`, `[…]`, `**` and `{a,b}`) is expanded into files and folders by one set of rules, and the paths are returned in order with `/` as the separator. A call that reads the content (paths of sources, results of ssot, and the search for test files) leaves the folders that match out. A pattern that leaves no file is taken as a pattern without files. A name that begins with `.` matches only when the pattern begins with `.` in that name. Upper and lower case are the same on macOS and Windows. An extended glob (such as `@(…)`), `{1..3}` and an escape by `\` are errors, and are not compared as they are.

- In "a pattern of sources that also names folders" of test/cli/check-sources.test.ts, a pattern that matches files and folders passes without the folders, and one that matches only folders fails.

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
- The lint rules (lintRules) and the checks of the matched content (deepValidation) are defined in the models under _models/. A custom scanner is defined in sources of speckeeper.config.ts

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

**COMPATIBILITY-010: Published names stay until the changelog announces a change**

The names of the values and the types that the entries of the package (`speckeeper`, `speckeeper/dsl`, `speckeeper/insight-provider` and `speckeeper/ssot`) export stay exported with the same arguments, return values and types until the changelog announces a change. A name that the product itself no longer uses stays too. A function that judges the same thing as lint calls the check of lint and does not implement the judgment again.

- All names of the values and the types that the entries of the published version 0.21.1 export are exported from the same entries.
- The functions that judge the levels of relations, their cycles and the references of the registry, and the table of the constraints of each relation type, return the same values as in the published version 0.21.1.

### 9.6 Deployability

**DEPLOYABILITY-010: npm Distribution**

Can be distributed as npm package

- Can publish package via npm publish
- Can install via npm install speckeeper

**DEPLOYABILITY-011: The bundle of the bin runs in a folder without the optional dependencies too**

The shipped bin of `speckeeper` (dist/speckeeper.bundle.mjs) starts in a folder without the optional dependency (@aaac/runtime) too, and what calls no LLM (--version and --show-prompt) runs.

- The tests "starts without @aaac/runtime installed" and "constructs LLM prompt from isolated directory (--show-prompt)" of test/bundle/isolation.test.ts pass.

**DEPLOYABILITY-012: The version number comes only from version of package.json**

--version, the version of the dependency in the package.json that init writes, and sourceVersion of insights use the value of version of package.json that the build embeds, and give the same version wherever they are placed.

**DEPLOYABILITY-013: An update of dependencies for a vulnerability is checked to bring in no new vulnerability**

The workflow that updates the dependencies compares the vulnerabilities of all lockfiles of the repository before and after the update, by the pairs of the ID of an advisory and a lockfile, fails when the update added one, and lists those that remain.

