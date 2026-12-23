// Leaves of the speckeeper Contracts (spec-draft 3.3, Custom Leaf): the processing of speckeeper that the BC vocabulary cannot express
// (loops, graph search). `bc` reads the signatures only; the bodies are the TypeScript run path.
// The rules are those of speckeeper's own checks: detectCycles (src/core/relation.ts) and
// checkRelationCycles (src/core/design-lint.ts), the coverage of the acceptance criteria by the test references, and the check of the CLI specifications.
import { leaf } from "behavior-contracts";

/** One element with the targets of its one-way relation types (traces and relatedTo are bidirectional and take no part in a cycle). */
export interface CycleNode {
  id: string;
  implementsTargets: string[];
  satisfiesTargets: string[];
  refinesTargets: string[];
  verifiesTargets: string[];
  verifiedByTargets: string[];
  dependsOnTargets: string[];
  usesTargets: string[];
  includesTargets: string[];
}

export interface Param {
  name: string;
  kind: string;
  alias?: string;
  type: string;
  description: string;
  required: boolean;
  default?: string;
  choices?: string[];
  example?: string;
}

export interface ExitCode {
  code: Int;
  description: string;
}

export interface TestSource {
  path: string;
  framework: string;
  resultPath?: string;
}

export interface Criterion {
  id: string;
  description: string;
  verificationMethod?: string;
}

/** The `implements` targets of a container. */
export interface ImplementsRow {
  implementsTargets: string[];
}

/** The `satisfies` targets of a requirement. */
export interface SatisfiesRow {
  satisfiesTargets: string[];
}

/** The `traces` targets of an entity. */
export interface TracesRow {
  tracesTargets: string[];
}

/** A requirement with its acceptance criteria. */
export interface CriteriaOfRequirement {
  id: string;
  acceptanceCriteria: Criterion[];
}

export interface CasePattern {
  acceptanceCriteriaId: string;
  pattern: string;
  description?: string;
}

/** A test reference with its test case patterns. */
export interface PatternsOfTest {
  id: string;
  testCasePatterns: CasePattern[];
}

export class Speckeeper {
  /**
   * The IDs of the elements whose relation closes a cycle through the one-way relations, one per closing relation (detectCycles).
   * A relation to an element that does not exist takes no part. The relations are ordered by source, type and target before the search,
   * as the reference graph orders them, so the same relation closes the cycle as in speckeeper.
   */
  @leaf static cycleSources(nodes: CycleNode[]): string[] {
    const declared = new Set(nodes.map((n) => n.id));
    const edges: { from: string; type: string; to: string }[] = [];
    for (const node of nodes) {
      const byType: [string, string[]][] = [
        ["implements", node.implementsTargets],
        ["satisfies", node.satisfiesTargets],
        ["refines", node.refinesTargets],
        ["verifies", node.verifiesTargets],
        ["verifiedBy", node.verifiedByTargets],
        ["dependsOn", node.dependsOnTargets],
        ["uses", node.usesTargets],
        ["includes", node.includesTargets],
      ];
      for (const [type, targets] of byType) for (const to of targets) if (declared.has(to)) edges.push({ from: node.id, type, to });
    }
    const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
    edges.sort((a, b) => compare(a.from, b.from) || compare(a.type, b.type) || compare(a.to, b.to));

    const graph = new Map<string, Set<string>>();
    for (const edge of edges) {
      if (!graph.has(edge.from)) graph.set(edge.from, new Set());
      (graph.get(edge.from) as Set<string>).add(edge.to);
    }
    const sources: string[] = [];
    const visited = new Set<string>();
    const stack = new Set<string>();
    const dfs = (node: string): void => {
      visited.add(node);
      stack.add(node);
      for (const neighbor of graph.get(node) ?? []) {
        if (!visited.has(neighbor)) dfs(neighbor);
        else if (stack.has(neighbor)) sources.push(node);
      }
      stack.delete(node);
    };
    for (const node of graph.keys()) if (!visited.has(node)) dfs(node);
    return sources;
  }

  /**
   * The IDs of the acceptance criteria with verificationMethod `test` that no test case pattern of any test reference names
   * (the coverage checker of TestRef: the criteria are those of every requirement model, the patterns those of every test reference).
   */
  @leaf static untestedCriteria(requirements: CriteriaOfRequirement[], testRefs: PatternsOfTest[]): string[] {
    return untestedOf(requirements, testRefs);
  }

  /**
   * The coverage checks whose rate is below the threshold, one text per check (`<check> <rate>% (<covered>/<total>)`); empty when every check reaches it.
   * The checks and their rates are those of `speckeeper check --coverage` (the rate is `Math.round(covered / total * 100)`, 100 when there is nothing to cover):
   * the functional requirements implemented by a container, the use cases (`UC-`) satisfied by a functional requirement, the entities that trace an artifact (`ART-`),
   * and the acceptance criteria verified by test that a test case pattern names.
   */
  @leaf static coverageBelowThreshold(
    threshold: Int,
    functionalRequirementIds: string[],
    containers: ImplementsRow[],
    functionalRequirements: SatisfiesRow[],
    usecaseIds: string[],
    entities: TracesRow[],
    requirements: CriteriaOfRequirement[],
    testRefs: PatternsOfTest[],
  ): string[] {
    const implemented = new Set(containers.flatMap((c) => c.implementsTargets));
    const satisfied = new Set(functionalRequirements.flatMap((r) => r.satisfiesTargets));
    const useCases = new Set(usecaseIds.filter((id) => id.startsWith("UC-")));
    const testable = requirements.flatMap((r) => r.acceptanceCriteria).filter((a) => a.verificationMethod === "test").length;
    const checks: { name: string; total: number; covered: number }[] = [
      { name: "container → functional-requirement", total: new Set(functionalRequirementIds).size, covered: new Set(functionalRequirementIds.filter((id) => implemented.has(id))).size },
      { name: "functional-requirement → usecase", total: useCases.size, covered: [...useCases].filter((id) => satisfied.has(id)).length },
      { name: "entity → artifact", total: entities.length, covered: entities.filter((e) => e.tracesTargets.some((t) => t.startsWith("ART-"))).length },
      { name: "test-ref → requirement", total: testable, covered: testable - untestedOf(requirements, testRefs).length },
    ];
    return checks.flatMap((c) => {
      const percent = c.total > 0 ? Math.round((c.covered / c.total) * 100) : 100;
      return percent < threshold ? [`${c.name} ${percent}% (${c.covered}/${c.total})`] : [];
    });
  }

  /** The values joined by `, `, for the reason of a violation. */
  @leaf static list(values: string[]): string {
    return values.join(", ");
  }

  /**
   * The differences between the specification of a command and its implementation: the declarations of `src/generated/program.ts`
   * Empty when they agree.
   */
  @leaf static implementationMismatches(name: string, parameters: Param[]): string[] {
    const impl = parseProgram(path().join(process.cwd(), "src/generated/program.ts")).get(name);
    if (impl === undefined) return [`Command '${name}' not found in implementation`];
    const errors: string[] = [];
    const mismatch = (message: string): void => {
      errors.push(`Command '${name}' ${message}`);
    };
    const describe = (value: string | number | boolean | undefined): string => (value === undefined ? "(none)" : JSON.stringify(value));
    const specOptions = parameters.filter((p) => p.kind === "option");
    for (const declared of specOptions) {
      const actual = impl.options.find((o) => o.name === declared.name);
      if (actual === undefined) {
        mismatch(`declares option '--${declared.name}' which the implementation does not have`);
        continue;
      }
      if (declared.alias !== actual.alias) mismatch(`option '--${declared.name}' has alias '${declared.alias ?? "(none)"}' in the spec but '${actual.alias ?? "(none)"}' in the implementation`);
      if ((declared.type !== "boolean") !== actual.takesValue) mismatch(`option '--${declared.name}' is type '${declared.type}' in the spec but ${actual.takesValue ? "takes" : "does not take"} a value in the implementation`);
      if (String(declared.default) !== String(actual.default)) mismatch(`option '--${declared.name}' defaults to ${describe(declared.default)} in the spec but ${describe(actual.default)} in the implementation`);
    }
    for (const actual of impl.options) {
      if (!specOptions.some((declared) => declared.name === actual.name)) mismatch(`implements option '--${actual.name}' which the spec does not declare`);
    }
    const specArguments = parameters.filter((p) => p.kind === "argument");
    const specNames = specArguments.map((p) => p.name).join(", ");
    const implNames = impl.arguments.map((a) => a.name).join(", ");
    if (specNames !== implNames) {
      mismatch(`takes arguments [${specNames}] in the spec but [${implNames}] in the implementation`);
    } else {
      specArguments.forEach((declared, index) => {
        const actual = impl.arguments[index] as { required: boolean };
        if (declared.required !== actual.required) mismatch(`argument '${declared.name}' is ${declared.required ? "required" : "optional"} in the spec but ${actual.required ? "required" : "optional"} in the implementation`);
      });
    }
    return errors;
  }

  /** The differences between the specification of a command and its declaration in `cli-contract.yaml` (checkCLICommandAgainstContract). A command the contract does not declare has none. */
  @leaf static contractMismatches(name: string, parameters: Param[], exitCodes: ExitCode[]): string[] {
    const commands = parseContract(path().join(process.cwd(), "cli-contract.yaml"));
    const declared = commands.get(name);
    if (declared === undefined) return [];
    const errors: string[] = [];
    const mismatch = (message: string): void => {
      errors.push(`Command '${name}' ${message}`);
    };
    const choices = (value: ContractValue): string => (value.schema?.enum ?? value.schema?.items?.enum ?? []).map(String).join(", ");
    for (const parameter of parameters) {
      const values = parameter.kind === "option" ? declared.options : declared.arguments;
      const value = values?.find((v) => v.name === parameter.name);
      if (value === undefined) continue;
      const label = parameter.kind === "option" ? `option '--${parameter.name}'` : `argument '${parameter.name}'`;
      if (parameter.required !== (value.required ?? false)) mismatch(`${label} is ${parameter.required ? "required" : "optional"} in the spec but ${value.required ? "required" : "optional"} in the contract`);
      const specChoices = (parameter.choices ?? []).join(", ");
      if (specChoices !== choices(value)) mismatch(`${label} takes [${specChoices}] in the spec but [${choices(value)}] in the contract`);
    }
    const specExits = exitCodes.map((e) => e.code).sort((a, b) => a - b).join(", ");
    const contractExits = Object.keys(declared.exits).map(Number).sort((a, b) => a - b).join(", ");
    if (specExits !== contractExits) mismatch(`exits with [${specExits}] in the spec but [${contractExits}] in the contract`);
    return errors;
  }

  /** The commands of the implementation (`src/generated/program.ts`) that run an action and whose name is not the name of a specification (cmd-impl-without-spec). */
  @leaf static commandsWithoutSpec(names: string[]): string[] {
    return [...parseProgram(path().join(process.cwd(), "src/generated/program.ts")).values()].filter((command) => command.runs && !names.includes(command.name)).map((command) => command.name);
  }

  /** The errors of the verification of the test source (verifyTests of src/core/dsl/test-verification.ts): no test file, a test case pattern that no file matches, a failed test. */
  @leaf static testErrors(source: TestSource, specIds: string[], patterns: CasePattern[]): string[] {
    if (source.path === "") return []; // speckeeper runs no external check for a specification whose source path is empty
    const verified = verifyTests(source, specIds, patterns);
    if (verified.files.length === 0) return [`Test file(s) not found: ${source.path}`];
    const errors: string[] = [];
    for (const pattern of verified.unmatchedPatterns) errors.push(`Test case pattern not matched for '${pattern.acceptanceCriteriaId}': ${pattern.pattern}`);
    if (verified.results !== undefined && verified.results.found) for (const id of verified.results.failed) errors.push(`Test for requirement '${id}' failed`);
    return errors;
  }

  /** The warnings of the verification of the test source: a requirement the test files do not name, a result file that cannot be read, a requirement with no result. */
  @leaf static testWarnings(source: TestSource, specIds: string[], patterns: CasePattern[]): string[] {
    if (source.path === "") return [];
    const verified = verifyTests(source, specIds, patterns);
    if (verified.files.length === 0) return [];
    const warnings: string[] = [];
    for (const id of verified.unmentionedSpecIds) warnings.push(`Requirement '${id}' not mentioned in test file(s)`);
    if (verified.results !== undefined) {
      if (!verified.results.found) warnings.push(`Test result file not readable: ${source.resultPath}`);
      else for (const id of verified.results.notFound) warnings.push(`No test result found for requirement '${id}'`);
    }
    return warnings;
  }
}

// ─── Helpers of the file-reading Leaves. They read the project in the working directory, as speckeeper does. ───

/** A built-in module of Node. A composed module imports nothing but behavior-contracts, so the Leaves reach the others this way. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const builtin = (name: string): any => (process as any).getBuiltinModule(name);
const fs = (): { readFileSync(p: string, e: string): string; statSync(p: string): { isFile(): boolean }; globSync(p: string, o: { cwd: string }): string[] } => builtin("node:fs");
const path = (): { join(...p: string[]): string } => builtin("node:path");
/** A package of the project in the working directory (yaml is a dependency of speckeeper). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const projectRequire = (name: string): any => builtin("node:module").createRequire(path().join(process.cwd(), "noop.js"))(name);
/** Where a spec ID starts and ends in a title or a file name (src/core/spec-id.ts). */
const specIdPatterns = (): { specIdInTitleSource(id: string): string; specIdInFileNameSource(id: string): string } => projectRequire("./src/core/spec-id.ts");

interface OptionImpl {
  name: string;
  alias?: string | undefined;
  takesValue: boolean;
  default?: string | number | boolean | undefined;
}
interface ArgumentImpl {
  name: string;
  required: boolean;
}
interface CommandImpl {
  name: string;
  options: OptionImpl[];
  arguments: ArgumentImpl[];
  /** Whether the command runs an action. A group that only holds subcommands (`ssot`) has none. */
  runs: boolean;
}
interface ContractValue {
  name: string;
  required?: boolean;
  schema?: { enum?: unknown[]; items?: { enum?: unknown[] } };
}
interface ContractCommand {
  options?: ContractValue[];
  arguments?: ContractValue[];
  exits: Record<string, unknown>;
}

/** The declaration table (`INPUT`) of the generated program, which `src/generated/program.ts` holds as JSON. */
interface ProgramTable {
  /** `action` is empty for the program itself and for a group that only holds subcommands (`ssot`). */
  commands: { node: number; name: string; commandId: string; action: string }[];
  options: { node: number; global: boolean; key: string; flags: string; kind: string }[];
  args: { node: number; name: string; required: boolean }[];
  /** The values the program gives each command's options when the invocation does not give them. */
  nodes: { initial: { key: string; kind: string; bool: boolean; text: string }[] }[];
}

/** The name and the one-letter alias of an option's flags (`-c, --config <path>`), and whether it takes a value. */
function parseOptionFlags(flags: string): { name: string; alias?: string | undefined; takesValue: boolean } {
  const parts = flags.split(", ").map((part) => part.split(" ")[0] as string);
  return {
    name: (parts.find((part) => part.startsWith("--")) as string).slice(2),
    alias: parts.find((part) => !part.startsWith("--"))?.slice(1),
    takesValue: flags.includes("<"),
  };
}

/** The commands, options and arguments the generated program defines. */
function parseProgram(filePath: string): Map<string, CommandImpl> {
  let content: string;
  try {
    content = fs().readFileSync(filePath, "utf-8");
  } catch {
    return new Map();
  }
  const table = JSON.parse(`${(content.split("const INPUT: RuntimeInput = ")[1] as string).split(/^\};$/m)[0]}}`) as ProgramTable;
  // The first command is the program itself.
  return new Map(
    table.commands.slice(1).map((command) => {
      const name = command.commandId || command.name;
      const initial = table.nodes[command.node]?.initial ?? [];
      const impl: CommandImpl = {
        name,
        options: table.options
          .filter((option) => option.node === command.node && !option.global)
          .map((option) => {
            // A `--no-x` flag shares its key with `--x`; the default is that of `--x`.
            const value = option.kind === "negate" ? undefined : initial.find((entry) => entry.key === option.key);
            return { ...parseOptionFlags(option.flags), default: value === undefined ? undefined : value.kind === "bool" ? value.bool : value.text };
          }),
        arguments: table.args.filter((argument) => argument.node === command.node),
        runs: command.action !== "",
      };
      return [name, impl];
    }),
  );
}

/** The commands `cli-contract.yaml` declares, by the name the specification uses. */
function parseContract(filePath: string): Map<string, ContractCommand> {
  const yaml = projectRequire("yaml");
  const contract = yaml.parse(fs().readFileSync(filePath, "utf-8")) as { command_sets: Record<string, { commands: Record<string, ContractCommand> }> };
  return new Map(Object.values(contract.command_sets).flatMap((set) => Object.entries(set.commands)));
}

interface Verified {
  files: string[];
  unmentionedSpecIds: string[];
  unmatchedPatterns: CasePattern[];
  results?: { found: boolean; failed: string[]; notFound: string[] };
}

/** verifyTests of src/core/dsl/test-verification.ts. The path is a file path or a glob that `fs.globSync` expands. */
function verifyTests(source: TestSource, specIds: string[], patterns: CasePattern[]): Verified {
  const cwd = process.cwd();
  const isGlob = /[*?[\]{}]/.test(source.path);
  const isFile = (file: string): boolean => {
    try {
      return fs().statSync(path().join(cwd, file)).isFile();
    } catch {
      return false;
    }
  };
  const files: string[] = isGlob ? fs().globSync(source.path, { cwd }) : isFile(source.path) ? [source.path] : [];
  const mentioned = new Set<string>();
  const matched = new Set<string>();
  for (const file of files) {
    let content: string;
    try {
      content = fs().readFileSync(path().join(cwd, file), "utf-8");
    } catch {
      continue;
    }
    for (const specId of specIds) {
      if (new RegExp(`(?:describe|it|test)\\s*\\(\\s*['"\`][^'"\`]*${specIdPatterns().specIdInTitleSource(specId)}`, "m").test(content)) mentioned.add(specId);
    }
    for (const pattern of patterns) if (new RegExp(pattern.pattern, "m").test(content)) matched.add(pattern.acceptanceCriteriaId);
  }
  const verified: Verified = {
    files,
    unmentionedSpecIds: specIds.filter((id) => !mentioned.has(id)),
    unmatchedPatterns: patterns.filter((p) => !matched.has(p.acceptanceCriteriaId)),
  };
  if (source.resultPath !== undefined) verified.results = parseTestResults(path().join(cwd, source.resultPath), specIds);
  return verified;
}

/** parseTestResults of src/core/dsl/test-verification.ts: a report that cannot be read is not found, never a pass. */
function parseTestResults(resultPath: string, specIds: string[]): { found: boolean; failed: string[]; notFound: string[] } {
  let report: { testResults?: { name?: string; status?: string; assertionResults?: { fullName?: string; status?: string }[] }[] };
  try {
    report = JSON.parse(fs().readFileSync(resultPath, "utf-8"));
  } catch {
    return { found: false, failed: [], notFound: [...specIds] };
  }
  const failed: string[] = [];
  const notFound: string[] = [];
  for (const specId of specIds) {
    let seen = false;
    let allPassed = true;
    const inFileName = new RegExp(specIdPatterns().specIdInFileNameSource(specId));
    const inTitle = new RegExp(specIdPatterns().specIdInTitleSource(specId));
    for (const suite of report.testResults ?? []) {
      if (inFileName.test(suite.name ?? "")) {
        seen = true;
        if (suite.status !== "passed") allPassed = false;
      }
      for (const assertion of suite.assertionResults ?? []) {
        if (inTitle.test(assertion.fullName ?? "")) {
          seen = true;
          if (assertion.status !== "passed") allPassed = false;
        }
      }
    }
    if (!seen) notFound.push(specId);
    else if (!allPassed) failed.push(specId);
  }
  return { found: true, failed, notFound };
}

/** The IDs of the acceptance criteria verified by test that no test case pattern names (one entry per criterion). */
function untestedOf(requirements: CriteriaOfRequirement[], testRefs: PatternsOfTest[]): string[] {
  const covered = new Set<string>();
  for (const ref of testRefs) for (const pattern of ref.testCasePatterns ?? []) covered.add(pattern.acceptanceCriteriaId);
  const untested: string[] = [];
  for (const requirement of requirements) {
    for (const criterion of requirement.acceptanceCriteria) {
      if (criterion.verificationMethod === "test" && !covered.has(criterion.id)) untested.push(criterion.id);
    }
  }
  return untested;
}
