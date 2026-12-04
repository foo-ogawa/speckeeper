// Converts the design data of speckeeper (design/*.yaml: the specifications of the 17 models) into the Instances of the Contracts in ssot/contracts
// (ssot/instances/<model>.yaml, one YAML document per specification, and ssot/instances/design.yaml). The Instances are generated, never edited by hand:
// `npm run ssot:convert` rewrites them, and CI fails when the committed Instances differ from the conversion (ssot/README.md).
// A deterministic function of the design data and the Contracts: the same input gives the same output.
//
// The conversion keeps what speckeeper keeps after it parses a specification with the Zod schema of its model:
//  - a property the Schema does not declare is dropped (Zod strips unknown keys), at every depth;
//  - a missing value that Zod defaults is written out: an array as `[]`, a boolean as `false` (`true` for `attributes[].required` of an entity);
//    an absent optional array that the Contract requires (`children`, `testCasePatterns`) is written as `[]` as well, which the checks treat the same way;
//  - the `default` of a command parameter, a union of string, number and boolean in Zod, is written as a string (docs of the Contract speckeeper.cli-command).
// speckeeper's generic `relations: [{ type, target, description }]` becomes one array of target IDs per type (`<type>Targets`) and
// `relationNotes` (a copy of the entries, which keeps the descriptions). Every Instance gets the `level` of its Contract.
// The aggregate Instance of speckeeper.design lists the IDs of every element, requirement, test reference and command.
// The Schema of each Contract is read with the public command `ssot-contracts resolve`, not through an internal module of the package.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { parse, stringify } from "yaml";

/** The Contract of each model of speckeeper (the `model` of an entry of the design data). */
const CONTRACT_OF_MODEL = {
  "functional-requirement": "speckeeper.functional-requirement",
  "nonfunctional-requirement": "speckeeper.nonfunctional-requirement",
  constraint: "speckeeper.constraint",
  usecase: "speckeeper.usecase",
  actor: "speckeeper.actor",
  term: "speckeeper.term",
  entity: "speckeeper.entity",
  "actor-component": "speckeeper.actor-component",
  "external-system": "speckeeper.external-system",
  container: "speckeeper.container",
  boundary: "speckeeper.boundary",
  layer: "speckeeper.layer",
  relation: "speckeeper.arch-relation",
  artifact: "speckeeper.artifact",
  "directory-entry": "speckeeper.directory-entry",
  "cli-command": "speckeeper.cli-command",
  "test-ref": "speckeeper.test-ref",
};

const RELATION_TYPES = ["implements", "satisfies", "refines", "verifies", "verifiedBy", "dependsOn", "uses", "includes", "traces", "relatedTo"];

/** `coverage.threshold` of speckeeper's configuration: the configuration sets none, so the default of `check --coverage` (src/cli/check.ts) applies. */
const COVERAGE_THRESHOLD = 80;

const REQUIREMENT_MODELS = new Set(["functional-requirement", "nonfunctional-requirement", "constraint"]);

/** The deepest nesting of `children` the Schema of speckeeper.directory-entry expands. */
const DIRECTORY_DEPTH = 3;

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/** `value` as Zod would parse it against `schema`: unknown keys dropped, defaults written (see the header). */
function normalize(value, schema, path) {
  if (Array.isArray(value) && schema.items !== undefined) return value.map((item) => normalize(item, schema.items, [...path, "*"]));
  if (!isObject(value) || schema.properties === undefined) return value;
  const result = {};
  for (const [key, child] of Object.entries(value)) {
    const childSchema = schema.properties[key];
    if (childSchema === undefined) continue;
    result[key] = key === "default" && (typeof child === "number" || typeof child === "boolean") ? String(child) : normalize(child, childSchema, [...path, key]);
  }
  for (const key of schema.required ?? []) {
    if (Object.hasOwn(result, key)) continue;
    const childSchema = schema.properties[key];
    if (childSchema?.type === "array") result[key] = [];
    else if (childSchema?.type === "boolean") result[key] = path.join(".") === "attributes.*" && key === "required";
  }
  return result;
}

/** The specifications of the design data, in the order of the files (by name) and of the entries. */
function readSpecs(designDir) {
  const specs = [];
  for (const name of readdirSync(designDir).filter((n) => /^[^/]+\.yaml$/.test(n)).sort()) {
    const document = parse(readFileSync(join(designDir, name), "utf8"));
    const entries = Array.isArray(document.entries) ? document.entries : [{ model: document.model, specs: document.specs }];
    for (const entry of entries) for (const data of entry.specs) specs.push({ model: entry.model, data });
  }
  return specs;
}

function checkDirectoryDepth(spec, depth) {
  const children = spec.children;
  if (!Array.isArray(children)) return;
  if (depth >= DIRECTORY_DEPTH) throw new Error(`the directory entry ${String(spec.id)} nests children deeper than ${DIRECTORY_DEPTH} levels, which the Contract speckeeper.directory-entry does not expand`);
  for (const child of children) if (isObject(child)) checkDirectoryDepth(child, depth + 1);
}

/** The Schema of a Contract and its level, from `ssot-contracts resolve` (run in `root`, where ssot.config.yaml names the Contract directories). */
function schemaReader(root) {
  const bin = join(root, "node_modules", ".bin", "ssot-contracts");
  const cache = new Map();
  return (model) => {
    const contractId = CONTRACT_OF_MODEL[model];
    if (contractId === undefined) throw new Error(`no Contract for the model ${model}`);
    let found = cache.get(model);
    if (found === undefined) {
      const resolved = JSON.parse(execFileSync(bin, ["resolve", "--contract", contractId, "--root", root], { encoding: "utf8" }));
      found = { schema: resolved.schema, level: resolved.schema.properties.level.const };
      cache.set(model, found);
    }
    return found;
  };
}

/** The Instances of the design data in `root`/design: path (relative to ssot/) -> text. */
export function convertDesign(root) {
  const schemaOf = schemaReader(root);
  const byModel = new Map();
  const idsByModel = new Map();
  const idsOf = (model) => idsByModel.get(model) ?? [];
  const elementIds = [];
  const requirementIds = [];
  const testRefIds = [];
  const commandIds = [];
  for (const { model, data } of readSpecs(join(root, "design"))) {
    const { schema, level } = schemaOf(model);
    if (model === "directory-entry") checkDirectoryDepth(data, 0);
    const base = normalize(data, schema, []);
    const instance = { id: data.id, level };
    for (const [key, value] of Object.entries(base)) if (key !== "id" && key !== "level") instance[key] = value;

    const relations = Array.isArray(data.relations) ? data.relations : [];
    for (const relation of relations) {
      if (!RELATION_TYPES.includes(relation.type)) throw new Error(`the relation type '${relation.type}' of ${String(data.id)} is not one of ${RELATION_TYPES.join(", ")}`);
    }
    for (const type of RELATION_TYPES) instance[`${type}Targets`] = relations.filter((r) => r.type === type).map((r) => r.target);
    instance.relationNotes = relations.map((r) => ({ type: r.type, target: r.target, ...(r.description === undefined ? {} : { description: r.description }) }));

    byModel.set(model, [...(byModel.get(model) ?? []), stringify(instance, { lineWidth: 0 })]);
    elementIds.push(String(data.id));
    idsByModel.set(model, [...idsOf(model), String(data.id)]);
    if (REQUIREMENT_MODELS.has(model)) requirementIds.push(String(data.id));
    if (model === "test-ref") testRefIds.push(String(data.id));
    if (model === "cli-command") commandIds.push(String(data.id));
  }

  const result = new Map();
  for (const model of Object.keys(CONTRACT_OF_MODEL)) {
    const documents = byModel.get(model);
    if (documents !== undefined) result.set(`instances/${model}.yaml`, documents.join("---\n"));
  }
  const design = {
    id: "design",
    elements: elementIds,
    requirements: requirementIds,
    testRefs: testRefIds,
    commands: commandIds,
    usecases: idsOf("usecase"),
    actors: idsOf("actor"),
    terms: idsOf("term"),
    artifacts: idsOf("artifact"),
    directoryEntries: idsOf("directory-entry"),
    functionalRequirements: idsOf("functional-requirement"),
    nonfunctionalRequirements: idsOf("nonfunctional-requirement"),
    containers: idsOf("container"),
    entities: idsOf("entity"),
    coverageThreshold: COVERAGE_THRESHOLD,
  };
  result.set("instances/design.yaml", stringify(design, { lineWidth: 0 }));
  return result;
}

/** Rewrites ssot/instances from the design data: `node ssot/convert.mjs` in the root of the repository. */
function main() {
  const root = resolve(".");
  for (const [path, text] of convertDesign(root)) {
    const target = join(root, "ssot", path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename)) main();
