// Leaves of the documents and the machine-readable files that speckeeper's own design is written into (docs/design/*.md, docs/directory-entries.md, specs/):
// the grouping, ordering and derived values (the category headings, the flag of a parameter, the JSON of the reference graph and of the entity schemas).
// The layout of the Markdown documents (headings, tables, separators) is the handlebars template of each Renderer Contract (ssot/renderers/export-*.md.hbs).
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

export interface ActorsDocument {
  specs: ActorDocRow[];
}

export interface ComponentsDocument {
  specs: ComponentDocRow[];
}

export interface ArtifactGroup {
  heading: string;
  specs: ArtifactDocRow[];
}

export interface ArtifactsDocument {
  groups: ArtifactGroup[];
  specs: ArtifactDocRow[];
}

export interface ParameterView {
  flag: string;
  kind: string;
  type: string;
  required: boolean;
  hasDefault: boolean;
  default: string;
  description: string;
}

export interface CommandView {
  id: string;
  name: string;
  description: string;
  hasSubCommands: boolean;
  parameters: ParameterView[];
  subCommands: SubCommandDocRow[];
  examples: string[];
  exitCodes: ExitCodeDocRow[];
}

export interface CommandsDocument {
  specs: CommandView[];
}

export interface RequirementGroup {
  heading: string;
  specs: RequirementDocRow[];
}

export interface RequirementsDocument {
  groups: RequirementGroup[];
  specs: RequirementDocRow[];
}

export interface EntitiesDocument {
  specs: EntityDocRow[];
}

export interface GlossaryDocument {
  specs: TermDocRow[];
}

export interface TestRefsDocument {
  specs: TestRefDocRow[];
}

export interface UseCasesDocument {
  specs: UseCaseDocRow[];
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

/** The JSON Schema keywords of one logical type of an entity attribute. */
type JsonSchemaProperty = Record<string, unknown>;

function logicalTypeSchema(attr: { type: string; enumValues?: string[]; itemType?: string; referenceTo?: string }, where: string): JsonSchemaProperty {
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

function attributeSchema(attr: AttributeDocRow, where: string): JsonSchemaProperty {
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
  /** The artifacts by category, in the order the categories first occur, with the heading of each category; and the artifacts in that order. */
  @leaf static artifactGroups(specs: ArtifactDocRow[]): ArtifactsDocument {
    const groups: ArtifactGroup[] = groupBy(specs, (s) => s.category).map(([category, members]) => ({ heading: ARTIFACT_CATEGORY_HEADINGS[category] || category, specs: members }));
    return { groups, specs: groups.flatMap((g) => g.specs) };
  }

  /** The commands with what the parameter table shows: the flag as it is typed (`-a, --name` or `<name>`), the type with its choices, the default. */
  @leaf static commandViews(specs: CommandDocRow[]): CommandView[] {
    return specs.map((spec) => ({
      id: spec.id,
      name: spec.name,
      description: spec.description,
      hasSubCommands: spec.subCommands.length > 0,
      parameters: spec.parameters.map((p) => ({
        flag: p.kind === "option" ? `${p.alias ? `-${p.alias}, ` : ""}--${p.name}` : `<${p.name}>`,
        kind: p.kind,
        type: p.choices && p.choices.length > 0 ? `${p.type} (${p.choices.join(", ")})` : p.type,
        required: p.required,
        hasDefault: p.default !== undefined,
        default: p.default !== undefined ? String(p.default) : "",
        description: p.description,
      })),
      subCommands: spec.subCommands,
      examples: spec.examples,
      exitCodes: spec.exitCodes,
    }));
  }

  /** The requirements by type, in the order the types first occur, with the heading of each type; and the requirements in their own order. */
  @leaf static requirementGroups(specs: RequirementDocRow[]): RequirementsDocument {
    return { groups: groupBy(specs, (s) => s.type).map(([type, members]) => ({ heading: REQUIREMENT_TYPE_LABELS[type] || type, specs: members })), specs };
  }

  /** The terms in alphabetical order of the term. */
  @leaf static termsByTerm(specs: TermDocRow[]): TermDocRow[] {
    return [...specs].sort((a, b) => a.term.localeCompare(b.term));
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
      const properties: { [name: string]: JsonSchemaProperty } = {};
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
