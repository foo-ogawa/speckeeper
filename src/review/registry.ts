import { buildReferenceGraph, buildRegistryFromConfig, type SpecEntry } from '../core/model.js';
import { checkSsotInventory, takesInventory, tracedFragments, type SsotInventory, type TracedFragment } from '../core/ssot-inventory.js';
import { loadSsotSpecs, withSsotSpecs, type SsotSpecs } from '../core/ssot-specs.js';
import type { LoadedConfig } from '../utils/config-loader.js';
import type { ReviewRegistry } from './types.js';

/** The registry checks select from and context providers read, built from config.specs (and the fragments, when the SSOT gives them) */
// @implements REVIEW-1200, REVIEW-1201
export function buildReviewRegistry(specEntries: SpecEntry[] | undefined, fragments: TracedFragment[] = []): ReviewRegistry {
  const content = specEntries?.map(entry => ({ ...entry, data: entry.data.map(withoutSourceFile) }));
  const models = buildRegistryFromConfig(content);
  const specs = new Map<string, unknown>();
  for (const map of Object.values(models)) {
    for (const [id, spec] of map) specs.set(id, spec);
  }
  return { models, graph: buildReferenceGraph(content), specs, fragments };
}

/** What the review of a project reads: the registry, and with `ssot` the Instances and the inventory of the sources, which the states of the requirements are read from */
// @implements REVIEW-1214, EVIDENCE-2
export interface ReviewProject {
  registry: ReviewRegistry;
  ssot?: SsotSpecs;
  inventory?: SsotInventory;
}

/** The registry of a project alone (`loadReviewProject`) */
// @implements REVIEW-1214
export const loadReviewRegistry = async (config: LoadedConfig): Promise<ReviewRegistry> => (await loadReviewProject(config)).registry;

/**
 * The registry of a project: config.specs, and with `ssot` the SSOT Instances (as `impact` reads them) and the fragments of the inventory of
 * the sources, which the context `ssot-trace` reads.
 */
// @implements REVIEW-1214, EVIDENCE-2
export async function loadReviewProject(config: LoadedConfig): Promise<ReviewProject> {
  if (config.ssot === undefined) return { registry: buildReviewRegistry(config.specs) };
  const ssot = await loadSsotSpecs(config.rootDir, config.ssot);
  const inventory = takesInventory(config.ssot) ? await checkSsotInventory(ssot, config.rootDir, config.ssot, config.configFile) : undefined;
  const registry = buildReviewRegistry(withSsotSpecs(config.specs, ssot), inventory === undefined ? [] : tracedFragments(inventory));
  return { registry, ssot, ...(inventory === undefined ? {} : { inventory }) };
}

/**
 * The spec without the file the loader read it from, so a spec judges and
 * hashes the same wherever the checkout is.
 */
// @implements RELIABILITY-017
function withoutSourceFile(spec: unknown): unknown {
  if (typeof spec !== 'object' || spec === null || !('_sourceFile' in spec)) return spec;
  return Object.fromEntries(Object.entries(spec).filter(([key]) => key !== '_sourceFile'));
}
