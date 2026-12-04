// Leaves of the documents and the machine-readable files that speckeeper's own design is written into (docs/design/*.md, docs/directory-entries.md,
// specs/): the layout that the `markdown` exporters of the models and the build of the reference graph used to produce. The operations of
// speckeeper.design hand the Instances in as rows, and the Renderer Contracts (ssot/renderers/export-*.yaml) write the text a Leaf returns.
// `bc` reads the signatures only; the bodies are the TypeScript run path.
import { leaf } from "behavior-contracts";

export interface ExportDocument {
  text: string;
}

export interface ExportTexts {
  texts: { [key: string]: string };
}

export interface ActorDocRow {
  id: string;
  name: string;
  type: string;
  description?: string;
}

export interface TechnologyDocRow {
  name: string;
  version?: string;
  description?: string;
}

export interface ComponentDocRow {
  id: string;
  name: string;
  type: string;
  description: string;
  technology?: TechnologyDocRow;
}

export interface ArtifactDocRow {
  id: string;
  name: string;
  category: string;
  location: string;
  purpose: string;
  driftTarget: boolean;
  generatedFrom?: string;
}

export interface ParameterDocRow {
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

export interface SubCommandDocRow {
  name: string;
  description: string;
  parameters: ParameterDocRow[];
  examples: string[];
}

export interface ExitCodeDocRow {
  code: Int;
  description: string;
}

export interface CommandDocRow {
  id: string;
  name: string;
  description: string;
  parameters: ParameterDocRow[];
  subCommands: SubCommandDocRow[];
  examples: string[];
  exitCodes: ExitCodeDocRow[];
}

export interface CriterionDocRow {
  id: string;
  description: string;
  verificationMethod?: string;
}

export interface RequirementDocRow {
  id: string;
  name: string;
  type: string;
  priority: string;
  category?: string;
  description: string;
  rationale?: string;
  acceptanceCriteria: CriterionDocRow[];
}

export interface AttributeConstraintsDocRow {
  minLength?: Float;
  maxLength?: Float;
  minimum?: Float;
  maximum?: Float;
  pattern?: string;
  format?: string;
}

export interface AttributeDocRow {
  name: string;
  type: string;
  required: boolean;
  description?: string;
  enumValues?: string[];
  referenceTo?: string;
  itemType?: string;
  constraints?: AttributeConstraintsDocRow;
}

export interface EntityDocRow {
  id: string;
  name: string;
  description: string;
  attributes: AttributeDocRow[];
}

export interface TermDocRow {
  id: string;
  term: string;
  category: string;
  definition: string;
  abbreviation?: string;
  expandedForm?: string;
}

export interface TestSourceDocRow {
  path: string;
  framework: string;
  resultPath?: string;
}

export interface TestPatternDocRow {
  acceptanceCriteriaId: string;
  pattern: string;
  description?: string;
}

export interface TestRefDocRow {
  id: string;
  description: string;
  source: TestSourceDocRow;
  verifiesRequirements: string[];
  implementsCommand?: string;
  testCasePatterns: TestPatternDocRow[];
}

export interface MainStepDocRow {
  stepNumber: Float;
  type: string;
  description: string;
  actorId?: string;
  screenId?: string;
  notes?: string;
  condition?: string;
  errorCaseId?: string;
  includedUseCaseId?: string;
  extensionPoint?: string;
}

export interface UseCaseDocRow {
  id: string;
  name: string;
  actor: string;
  mainFlow: MainStepDocRow[];
}

export interface DirectoryDocLeaf {
  id: string;
  path: string;
  description: string;
  artifactId?: string;
  filePattern?: string;
}

export interface DirectoryDocChild2 {
  id: string;
  path: string;
  artifactId?: string;
  filePattern?: string;
  description: string;
  children?: DirectoryDocLeaf[];
}

export interface DirectoryDocChild1 {
  id: string;
  path: string;
  artifactId?: string;
  filePattern?: string;
  description: string;
  children?: DirectoryDocChild2[];
}

export interface DirectoryDocRow {
  path: string;
  description: string;
  children: DirectoryDocChild1[];
}

export interface RelationNoteDocRow {
  type: string;
  target: string;
  description?: string;
}

export interface GraphElementRow {
  id: string;
  relationNotes: RelationNoteDocRow[];
}

/** The IDs of the specifications of each model of speckeeper, in the order the aggregate Instance lists them. */
export interface ModelIdLists {
  usecases: string[];
  actors: string[];
  terms: string[];
  entities: string[];
  actorComponents: string[];
  externalSystems: string[];
  containers: string[];
  boundaries: string[];
  layers: string[];
  archRelations: string[];
  artifacts: string[];
  directoryEntries: string[];
  commands: string[];
  testRefs: string[];
  functionalRequirements: string[];
  nonfunctionalRequirements: string[];
  constraints: string[];
}

const REQUIREMENT_TYPE_LABELS: Record<string, string> = {
  functional: "Functional Requirements",
  "non-functional": "Non-Functional Requirements",
  constraint: "Constraints",
};

const ARTIFACT_CATEGORY_HEADINGS: Record<string, string> = {
  ssot: "SSOT (Single Source of Truth)",
  "human-readable": "Human-readable artifacts",
  "machine-readable": "Machine-readable artifacts",
  implementation: "Implementation code",
};

const MODEL_OF_LIST: [keyof ModelIdLists, string][] = [
  ["usecases", "usecase"],
  ["actors", "actor"],
  ["terms", "term"],
  ["entities", "entity"],
  ["actorComponents", "actor-component"],
  ["externalSystems", "external-system"],
  ["containers", "container"],
  ["boundaries", "boundary"],
  ["layers", "layer"],
  ["archRelations", "relation"],
  ["artifacts", "artifact"],
  ["directoryEntries", "directory-entry"],
  ["commands", "cli-command"],
  ["testRefs", "test-ref"],
  ["functionalRequirements", "functional-requirement"],
  ["nonfunctionalRequirements", "nonfunctional-requirement"],
  ["constraints", "constraint"],
];

const compareStrings = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Groups `items` by `key`, in the order the keys first occur. */
function groupBy<T>(items: T[], key: (item: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const list = groups.get(key(item)) ?? [];
    list.push(item);
    groups.set(key(item), list);
  }
  return Array.from(groups.entries());
}

/** A document whose sections are separated by `---` lines: the last separator is dropped, as the exporters did. */
const withoutLastSeparator = (lines: string[]): string => lines.join("\n").replace(/\n---\n\n$/, "\n");

/** The JSON Schema keywords of one logical type of an entity attribute. */
type SchemaProperty = Record<string, unknown>;

function logicalTypeSchema(attr: { type: string; enumValues?: string[]; itemType?: string; referenceTo?: string }, where: string): SchemaProperty {
  switch (attr.type) {
    case "string":
      return { type: "string" };
    case "number":
      return { type: "number" };
    case "integer":
      return { type: "integer" };
    case "boolean":
      return { type: "boolean" };
    case "date":
      return { type: "string", format: "date" };
    case "datetime":
      return { type: "string", format: "date-time" };
    case "time":
      return { type: "string", format: "time" };
    case "uuid":
      return { type: "string", format: "uuid" };
    case "email":
      return { type: "string", format: "email" };
    case "url":
      return { type: "string", format: "uri" };
    case "json":
      return {};
    case "array":
      return attr.itemType ? { type: "array", items: logicalTypeSchema({ type: attr.itemType }, where) } : { type: "array" };
    case "enum":
      if (!attr.enumValues || attr.enumValues.length === 0) throw new Error(`${where}: attribute of type "enum" requires enumValues`);
      return { type: "string", enum: attr.enumValues };
    case "reference":
      return attr.referenceTo ? { type: "string", $comment: `Reference to ${attr.referenceTo}` } : { type: "string" };
    default:
      throw new Error(`${where}: unknown attribute type "${attr.type}"`);
  }
}

function attributeSchema(attr: AttributeDocRow, where: string): SchemaProperty {
  const property = logicalTypeSchema(attr, where);
  if (attr.description) property["description"] = attr.description;
  const constraints = attr.constraints;
  if (constraints) {
    if (constraints.minLength !== undefined) property["minLength"] = constraints.minLength;
    if (constraints.maxLength !== undefined) property["maxLength"] = constraints.maxLength;
    if (constraints.minimum !== undefined) property["minimum"] = constraints.minimum;
    if (constraints.maximum !== undefined) property["maximum"] = constraints.maximum;
    if (constraints.pattern !== undefined) property["pattern"] = constraints.pattern;
    if (constraints.format !== undefined) property["format"] = constraints.format;
  }
  return property;
}

export class SpeckeeperExport {
  /** docs/design/actors.md */
  @leaf static actors(specs: ActorDocRow[]): string {
    const lines: string[] = [];
    lines.push("# Actors");
    lines.push("");
    lines.push("| ID | Name | Type | Description |");
    lines.push("|----|------|------|-------------|");
    for (const spec of specs) lines.push(`| ${spec.id} | ${spec.name} | ${spec.type} | ${spec.description || ""} |`);
    lines.push("");
    lines.push("---");
    for (const spec of specs) {
      lines.push("");
      lines.push(`## ${spec.id}: ${spec.name}`);
      lines.push("");
      lines.push(`**Type**: ${spec.type}`);
      lines.push("");
      lines.push("### Description");
      lines.push("");
      lines.push(spec.description || "");
      lines.push("");
      lines.push("---");
    }
    return lines.join("\n");
  }

  /** docs/design/arch-actors.md, external-systems.md and containers.md */
  @leaf static components(specs: ComponentDocRow[]): string {
    const lines: string[] = [];
    lines.push("# Components");
    lines.push("");
    lines.push("| ID | Name | Type | Description |");
    lines.push("|----|------|------|-------------|");
    for (const spec of specs) lines.push(`| ${spec.id} | ${spec.name} | ${spec.type} | ${spec.description} |`);
    lines.push("");
    lines.push("---");
    lines.push("");
    for (const spec of specs) {
      lines.push(`## ${spec.id}: ${spec.name}`);
      lines.push("");
      lines.push(`**Type**: ${spec.type}`);
      if (spec.technology) lines.push(`**Technology**: ${spec.technology.name}`);
      lines.push("");
      lines.push(spec.description);
      lines.push("");
      lines.push("---");
      lines.push("");
    }
    return withoutLastSeparator(lines);
  }

  /** docs/design/artifacts.md */
  @leaf static artifacts(specs: ArtifactDocRow[]): string {
    const lines: string[] = [];
    lines.push("# Artifacts");
    lines.push("");
    const byCategory = groupBy(specs, (s) => s.category);
    for (const [category, categorySpecs] of byCategory) {
      lines.push(`## ${ARTIFACT_CATEGORY_HEADINGS[category] || category}`);
      lines.push("");
      lines.push("| ID | Name | Location | Purpose | Drift Target |");
      lines.push("|----|------|----------|---------|--------------|");
      for (const spec of categorySpecs) {
        lines.push(`| ${spec.id} | ${spec.name} | \`${spec.location}\` | ${spec.purpose} | ${spec.driftTarget ? "Yes" : "No"} |`);
      }
      lines.push("");
    }
    lines.push("---");
    lines.push("");
    for (const [, categorySpecs] of byCategory) {
      for (const spec of categorySpecs) {
        lines.push(`## ${spec.id}: ${spec.name}`);
        lines.push("");
        lines.push(`**Category**: ${spec.category} | **Location**: \`${spec.location}\` | **Drift Target**: ${spec.driftTarget ? "Yes" : "No"}`);
        if (spec.generatedFrom) lines.push(`**Generated From**: ${spec.generatedFrom}`);
        lines.push("");
        lines.push("### Purpose");
        lines.push("");
        lines.push(spec.purpose);
        lines.push("");
        lines.push("---");
        lines.push("");
      }
    }
    return withoutLastSeparator(lines);
  }

  /** docs/design/cli-commands.md */
  @leaf static commands(specs: CommandDocRow[]): string {
    const lines: string[] = [];
    lines.push("# CLI Commands");
    lines.push("");
    lines.push("| Command | Description |");
    lines.push("|---------|-------------|");
    for (const spec of specs) lines.push(`| ${spec.name} | ${spec.description} |`);
    lines.push("");
    lines.push("---");
    lines.push("");
    for (const spec of specs) {
      lines.push(`## ${spec.id}: ${spec.name}`);
      lines.push("");
      lines.push(spec.description);
      lines.push("");
      lines.push("### Usage");
      lines.push("");
      lines.push("```bash");
      if (spec.subCommands.length > 0) lines.push(`speckeeper ${spec.name} <subcommand> [options]`);
      else lines.push(`speckeeper ${spec.name} [options]`);
      lines.push("```");
      lines.push("");
      if (spec.parameters.length > 0) {
        lines.push("### Parameters");
        lines.push("");
        lines.push("| Name | Kind | Type | Required | Default | Description |");
        lines.push("|------|------|------|----------|---------|-------------|");
        for (const p of spec.parameters) {
          const alias = p.alias ? `-${p.alias}, ` : "";
          const flag = p.kind === "option" ? `${alias}--${p.name}` : `<${p.name}>`;
          const req = p.required ? "✓" : "";
          const def = p.default !== undefined ? String(p.default) : "-";
          const type = p.choices && p.choices.length > 0 ? `${p.type} (${p.choices.join(", ")})` : p.type;
          lines.push(`| ${flag} | ${p.kind} | ${type} | ${req} | ${def} | ${p.description} |`);
        }
        lines.push("");
      }
      if (spec.subCommands.length > 0) {
        lines.push("### Subcommands");
        lines.push("");
        for (const sub of spec.subCommands) {
          lines.push(`#### ${sub.name}`);
          lines.push("");
          lines.push(sub.description);
          lines.push("");
        }
      }
      if (spec.examples.length > 0) {
        lines.push("### Examples");
        lines.push("");
        lines.push("```bash");
        lines.push(spec.examples.join("\n"));
        lines.push("```");
        lines.push("");
      }
      if (spec.exitCodes.length > 0) {
        lines.push("### Exit Codes");
        lines.push("");
        lines.push("| Code | Description |");
        lines.push("|------|-------------|");
        for (const ec of spec.exitCodes) lines.push(`| ${ec.code} | ${ec.description} |`);
        lines.push("");
      }
      lines.push("---");
      lines.push("");
    }
    return lines.join("\n").replace(/\n---\n\n$/s, "\n");
  }

  /** docs/design/functional-requirements.md, nonfunctional-requirements.md and constraints.md */
  @leaf static requirements(specs: RequirementDocRow[]): string {
    const lines: string[] = [];
    lines.push("# Requirements");
    lines.push("");
    for (const [type, typeSpecs] of groupBy(specs, (s) => s.type)) {
      lines.push(`## ${REQUIREMENT_TYPE_LABELS[type] || type}`);
      lines.push("");
      lines.push("| ID | Name | Priority | Category |");
      lines.push("|----|------|----------|----------|");
      for (const spec of typeSpecs) lines.push(`| ${spec.id} | ${spec.name} | ${spec.priority} | ${spec.category || "-"} |`);
      lines.push("");
    }
    lines.push("---");
    lines.push("");
    for (let i = 0; i < specs.length; i++) {
      const spec = specs[i] as RequirementDocRow;
      lines.push(`## ${spec.id}: ${spec.name}`);
      lines.push("");
      lines.push(`**Type**: ${spec.type} | **Priority**: ${spec.priority} | **Category**: ${spec.category || "-"}`);
      lines.push("");
      lines.push(spec.description);
      lines.push("");
      if (spec.rationale) {
        lines.push("### Rationale");
        lines.push("");
        lines.push(spec.rationale);
        lines.push("");
      }
      lines.push("### Acceptance Criteria");
      lines.push("");
      for (const ac of spec.acceptanceCriteria) {
        const method = ac.verificationMethod ? ` [${ac.verificationMethod}]` : "";
        lines.push(`- **${ac.id}**: ${ac.description}${method}`);
      }
      if (i < specs.length - 1) {
        lines.push("");
        lines.push("---");
        lines.push("");
      }
    }
    return lines.join("\n");
  }

  /** docs/design/entities.md */
  @leaf static entities(specs: EntityDocRow[]): string {
    const lines: string[] = [];
    lines.push("# Entities");
    lines.push("");
    lines.push("| ID | Name | Description |");
    lines.push("|----|------|-------------|");
    for (const spec of specs) lines.push(`| ${spec.id} | ${spec.name} | ${spec.description} |`);
    lines.push("");
    lines.push("---");
    lines.push("");
    for (const spec of specs) {
      lines.push(`## ${spec.id}: ${spec.name}`);
      lines.push("");
      lines.push(spec.description);
      lines.push("");
      lines.push("### Attributes");
      lines.push("");
      lines.push("| Name | Type | Required | Description |");
      lines.push("|------|------|----------|-------------|");
      for (const attr of spec.attributes) lines.push(`| ${attr.name} | ${attr.type} | ${attr.required ? "Yes" : "No"} | ${attr.description || ""} |`);
      lines.push("");
      lines.push("---");
      lines.push("");
    }
    return withoutLastSeparator(lines);
  }

  /** docs/design/glossary.md */
  @leaf static glossary(specs: TermDocRow[]): string {
    const lines: string[] = [];
    lines.push("# Glossary");
    lines.push("");
    const sorted = [...specs].sort((a, b) => a.term.localeCompare(b.term));
    for (const spec of sorted) lines.push(`- **${spec.term}**: ${spec.definition}`);
    lines.push("");
    lines.push("---");
    lines.push("");
    for (let i = 0; i < sorted.length; i++) {
      const spec = sorted[i] as TermDocRow;
      lines.push(`## ${spec.id}: ${spec.term}`);
      lines.push("");
      lines.push(`**Category**: ${spec.category}`);
      if (spec.abbreviation) lines.push(`**Abbreviation**: ${spec.abbreviation}`);
      if (spec.expandedForm) lines.push(`**Expanded Form**: ${spec.expandedForm}`);
      lines.push("");
      lines.push("### Definition");
      lines.push("");
      lines.push(spec.definition);
      if (i < sorted.length - 1) {
        lines.push("");
        lines.push("---");
        lines.push("");
      }
    }
    return lines.join("\n");
  }

  /** docs/design/test-refs.md */
  @leaf static testRefs(specs: TestRefDocRow[]): string {
    const lines: string[] = [];
    lines.push("# Test Reference List");
    lines.push("");
    lines.push("| ID | Description | Framework | Requirements Count |");
    lines.push("|----|-------------|-----------|-------------------|");
    for (const spec of specs) lines.push(`| ${spec.id} | ${spec.description} | ${spec.source.framework} | ${spec.verifiesRequirements.length} |`);
    lines.push("");
    lines.push("---");
    lines.push("");
    for (const spec of specs) {
      lines.push(`## ${spec.id}: ${spec.description}`);
      lines.push("");
      lines.push("### Test Source");
      lines.push("");
      lines.push(`- **Path**: \`${spec.source.path}\``);
      lines.push(`- **Framework**: ${spec.source.framework}`);
      if (spec.source.resultPath) lines.push(`- **Result JSON**: \`${spec.source.resultPath}\``);
      lines.push("");
      lines.push("### Verified Requirements");
      lines.push("");
      for (const reqId of spec.verifiesRequirements) lines.push(`- ${reqId}`);
      lines.push("");
      if (spec.implementsCommand) {
        lines.push("### Implemented Command");
        lines.push("");
        lines.push(`- ${spec.implementsCommand}`);
        lines.push("");
      }
      if (spec.testCasePatterns.length > 0) {
        lines.push("### Test Case Patterns");
        lines.push("");
        lines.push("| Acceptance Criteria ID | Pattern | Description |");
        lines.push("|------------------------|---------|-------------|");
        for (const p of spec.testCasePatterns) lines.push(`| ${p.acceptanceCriteriaId} | \`${p.pattern}\` | ${p.description || "-"} |`);
        lines.push("");
      }
      lines.push("---");
      lines.push("");
    }
    return lines.join("\n").replace(/\n---\n\n$/s, "\n");
  }

  /** docs/design/usecases.md */
  @leaf static usecases(specs: UseCaseDocRow[]): string {
    const lines: string[] = [];
    lines.push("# Use Cases");
    lines.push("");
    lines.push("| ID | Name | Actor |");
    lines.push("|----|------|-------|");
    for (const spec of specs) lines.push(`| ${spec.id} | ${spec.name} | ${spec.actor} |`);
    lines.push("");
    lines.push("---");
    for (const spec of specs) {
      lines.push("");
      lines.push(`## ${spec.id}: ${spec.name}`);
      lines.push("");
      lines.push(`**Actor**: ${spec.actor}`);
      lines.push("");
      lines.push("### Main Flow");
      lines.push("");
      for (const step of spec.mainFlow) lines.push(`${step.stepNumber}. ${step.description}`);
      lines.push("");
      lines.push("---");
    }
    return lines.join("\n");
  }

  /** docs/directory-entries.md: the tree of the entries whose path is a single segment, with their children. */
  @leaf static directoryEntries(entries: DirectoryDocRow[]): string {
    type Entry = { path: string; description: string; children?: Entry[] };
    const lines: string[] = [];
    lines.push("```");
    const draw = (entry: Entry, indent: string, isLast: boolean): void => {
      const prefix = isLast ? "└── " : "├── ";
      const comment = entry.description ? `  # ${entry.description}` : "";
      lines.push(`${indent}${prefix}${entry.path}${comment}`);
      const children = entry.children ?? [];
      if (children.length > 0) {
        const childIndent = indent + (isLast ? "    " : "│   ");
        children.forEach((child, index) => draw(child, childIndent, index === children.length - 1));
      }
    };
    const roots = entries.filter((e) => !e.path.includes("/") || e.path.split("/").filter(Boolean).length === 1);
    roots.forEach((entry, index) => draw(entry, "", index === roots.length - 1));
    lines.push("```");
    return lines.join("\n");
  }

  /** specs/index.json: the reference graph of every specification (nodes by ID and model, edges by origin, type and target), as JSON text. */
  @leaf static referenceGraph(models: ModelIdLists, elements: GraphElementRow[]): string {
    const nodes: { id: string; model: string }[] = [];
    for (const [list, model] of MODEL_OF_LIST) for (const id of models[list]) nodes.push({ id, model });
    const edges: { from: string; type: string; to: string; description?: string }[] = [];
    for (const element of elements) {
      for (const note of element.relationNotes) {
        edges.push({ from: element.id, type: note.type, to: note.target, ...(note.description !== undefined ? { description: note.description } : {}) });
      }
    }
    nodes.sort((a, b) => compareStrings(a.id, b.id) || compareStrings(a.model, b.model));
    edges.sort((a, b) => compareStrings(a.from, b.from) || compareStrings(a.type, b.type) || compareStrings(a.to, b.to));
    return JSON.stringify({ nodes, edges }, null, 2) + "\n";
  }

  /** specs/schemas/entities/<ID>.json: the JSON Schema each entity describes (its attributes become properties), as JSON text by entity ID. */
  @leaf static entitySchemas(entities: EntityDocRow[]): ExportTexts {
    const texts: { [key: string]: string } = {};
    for (const entity of entities) {
      const properties: { [name: string]: SchemaProperty } = {};
      const required: string[] = [];
      for (const attr of entity.attributes) {
        properties[attr.name] = attributeSchema(attr, `${entity.id}.${attr.name}`);
        if (attr.required !== false) required.push(attr.name);
      }
      const schema: Record<string, unknown> = {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        $id: `${entity.id}.json`,
        title: entity.name,
        description: entity.description,
        type: "object",
        properties,
      };
      if (required.length > 0) schema["required"] = required;
      texts[entity.id] = JSON.stringify(schema, null, 2) + "\n";
    }
    return { texts };
  }
}
