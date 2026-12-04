// Rewrites the lists of IDs of the aggregate Instance (ssot/models/design.yaml) from the Instance files of the models (ssot/instances/<model>.yaml).
// The Instances of the models are the source of truth and are edited by hand; the aggregate Instance of speckeeper.design only indexes their IDs
// (which the invariants and the operations that look at the whole design read through Relations), so it is generated and never edited by hand,
// except `coverageThreshold`, which it keeps. `ssot-contracts validate` fails for an Instance that the aggregate does not list
// (speckeeper.element.memberOfDesign), and CI fails when the committed aggregate differs from this script's output.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import process from "node:process";
import { parse, parseAllDocuments, stringify } from "yaml";

/** The Instance file (the model of speckeeper) of each list of the aggregate Instance, in the order the lists are written. */
const LISTS = [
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

const REQUIREMENT_MODELS = ["functional-requirement", "nonfunctional-requirement", "constraint"];

/** The IDs of the Instances in `ssot/instances/<model>.yaml`, in the order of the file. */
function idsOf(instances, model) {
  const text = readFileSync(join(instances, `${model}.yaml`), "utf8");
  return parseAllDocuments(text).map((document) => document.toJSON().id);
}

/** The text of the aggregate Instance for the Instances under `root`/ssot/instances, with the threshold of the existing one. */
export function aggregate(root) {
  const instances = join(root, "ssot", "instances");
  const existing = parse(readFileSync(join(root, "ssot", "models", "design.yaml"), "utf8"));
  const byModel = new Map(LISTS.map(([, model]) => [model, idsOf(instances, model)]));
  const known = new Set(LISTS.map(([, model]) => `${model}.yaml`));
  const stray = readdirSync(instances).filter((name) => !known.has(name));
  if (stray.length > 0) throw new Error(`Instance files that no list of the aggregate Instance covers: ${stray.join(", ")}`);
  const design = {
    id: "design",
    elements: LISTS.flatMap(([, model]) => byModel.get(model)),
    requirements: REQUIREMENT_MODELS.flatMap((model) => byModel.get(model)),
  };
  for (const [list, model] of LISTS) design[list] = byModel.get(model);
  design.coverageThreshold = existing.coverageThreshold;
  return stringify(design, { lineWidth: 0 });
}

/** `node ssot/aggregate.mjs` in the root of the repository. */
function main() {
  const root = resolve(".");
  writeFileSync(join(root, "ssot", "models", "design.yaml"), aggregate(root));
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename)) main();
