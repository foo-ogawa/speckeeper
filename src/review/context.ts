/**
 * Context providers: build the context of one target's packet.
 */
import YAML from 'yaml';
import { compareStrings, traverseReferenceGraph, type ReachedSpec, type ReferenceGraph, type ReferenceGraphEdge } from '../core/model.js';
import type { TracedFragment } from '../core/ssot-inventory.js';
import { REQUIREMENT_CONTRACTS } from '../core/ssot-names.js';
import { partKey } from './packet.js';
import type { ContextPart, ContextProvider, ContextResult, ReviewRegistry, ReviewTarget } from './types.js';

// @implements REVIEW-1201
export interface RelationsContextOptions {
  /** Relations to follow from the target's specs. Default 1 */
  depth?: number;
  /** Follow only these relation types */
  relationTypes?: string[];
  /** Follow only the relations this returns true for (sees type and description) */
  edgeFilter?: (edge: ReferenceGraphEdge) => boolean;
}

/**
 * The built-in `relations` context: the target's specs, followed by the specs
 * reachable from them over the reference graph, in YAML.
 *
 * The specs are found with the traversal impact uses (both directions), so the
 * set of specs whose change makes a record stale is the set impact reports.
 */
// @implements REVIEW-1201
export function relationsContext(options: RelationsContextOptions = {}): ContextProvider {
  const depth = options.depth ?? 1;
  const { relationTypes, edgeFilter } = options;
  const follow = (edge: ReferenceGraphEdge): boolean =>
    (relationTypes === undefined || relationTypes.includes(edge.type)) &&
    (edgeFilter === undefined || edgeFilter(edge));

  return {
    id: 'relations',
    build(target: ReviewTarget, registry: ReviewRegistry): ContextResult {
      const targetIds = new Set(target.specIds);
      const related = new Map<string, { reached: ReachedSpec; path: ReferenceGraphEdge[] }>();
      for (const specId of target.specIds) {
        const reachedSpecs = traverseReferenceGraph(registry.graph, specId, { depth, direction: 'both', edgeFilter: follow });
        const via = new Map(reachedSpecs.map(r => [r.id, r.via]));
        for (const reached of reachedSpecs) {
          if (targetIds.has(reached.id)) continue;
          const known = related.get(reached.id);
          if (!known || reached.depth < known.reached.depth) {
            related.set(reached.id, { reached, path: pathBack(reached.id, specId, via) });
          }
        }
      }

      const relatedEntries = [...related.values()].sort((a, b) =>
        a.reached.depth - b.reached.depth || compareStrings(a.reached.id, b.reached.id));

      const body = YAML.stringify({
        target: target.specIds.map(id => registry.specs.get(id)),
        related: relatedEntries.map(({ reached }) => ({
          relation: reached.via,
          depth: reached.depth,
          model: reached.model,
          spec: registry.specs.get(reached.id),
        })),
      }, { lineWidth: 0 });

      return {
        body,
        inputs: [...target.specIds, ...relatedEntries.map(e => e.reached.id)],
        paths: Object.fromEntries(relatedEntries.map(e => [e.reached.id, e.path])),
      };
    },
  };
}

/**
 * The built-in `ssot-trace` context: each spec of the target (an SSOT Instance, as YAML), with the fragments of the sources whose
 * annotation `implements` names it and the tests whose annotation `verifies` names it or one of its acceptance criteria, each with its file, its name and its
 * text. The text is in the body, so a change of a fragment changes the packet hash and makes the record stale; each fragment is an input of its
 * own, named with the item that it is tied to, with the relations from that item to its requirements.
 */
// @implements REVIEW-1214, REVIEW-1215
export function ssotTraceContext(): ContextProvider {
  return {
    id: 'ssot-trace',
    build(target: ReviewTarget, registry: ReviewRegistry): ContextResult {
      const { fragments = [] } = registry;
      const parts: ContextPart[] = [];
      const paths: Record<string, ReferenceGraphEdge[]> = {};
      const tied = (id: string, relation: 'implements' | 'verifies', found: TracedFragment[]) => {
        const path = requirementsOf(registry.graph, id);
        // The name tells a fragment, with its place among those of the same name: its lines change with every change above it
        const named = new Map<string, number>();
        return found.map(({ path: file, name: declared, text }) => {
          const nth = (named.get(`${file}#${declared}`) ?? 0) + 1;
          named.set(`${file}#${declared}`, nth);
          const name = nth === 1 ? declared : `${declared} [${nth}]`;
          const part = { path: file, name: `${name} (${relation} ${id})`, text };
          parts.push(part);
          if (path.length > 0) paths[partKey(part)] = path;
          return { file, name, text };
        });
      };
      const body = YAML.stringify({
        target: target.specIds.map(id => {
          const spec = registry.specs.get(id) as Record<string, unknown> | undefined;
          const criteria = ((spec?.['acceptanceCriteria'] as { id?: unknown }[] | undefined) ?? []).map(c => c.id);
          const names = new Set<unknown>([id, ...criteria]);
          return {
            id,
            item: spec === undefined ? null : Object.fromEntries(Object.entries(spec).filter(([key]) => key !== 'relations')),
            implementedBy: tied(id, 'implements', fragments.filter(f => f.implements.includes(id))),
            verifiedBy: tied(id, 'verifies', fragments.filter(f => f.verifies.some(v => names.has(v)))),
          };
        }),
      }, { lineWidth: 0 });
      return { body, inputs: [...target.specIds], parts, paths };
    },
  };
}

/**
 * The relations from an item of the SSOT to the requirements that it satisfies, directly or (a decision) through the design item that it refines;
 * none for a requirement, which its fragments name themselves
 */
// @implements REVIEW-1215
function requirementsOf(graph: ReferenceGraph, id: string, seen = new Set<string>()): ReferenceGraphEdge[] {
  const isRequirement = (spec: string) => graph.nodes.some(node => node.id === spec && REQUIREMENT_CONTRACTS.has(`speckeeper.${node.model}`));
  if (seen.has(id) || isRequirement(id)) return [];
  seen.add(id);
  return graph.edges.filter(edge => edge.from === id).flatMap(edge => {
    if (edge.type === 'satisfies') return isRequirement(edge.to) ? [edge] : [];
    if (edge.type !== 'refines') return [];
    const rest = requirementsOf(graph, edge.to, seen);
    return rest.length > 0 ? [edge, ...rest] : [];
  });
}

/** The relations from `start` to `id`, following each reached spec's `via` edge back */
// @implements REVIEW-1201, REVIEW-1206
function pathBack(id: string, start: string, via: Map<string, ReferenceGraphEdge>): ReferenceGraphEdge[] {
  const steps: ReferenceGraphEdge[] = [];
  for (let current = id, edge = via.get(current); edge && current !== start; edge = via.get(current)) {
    steps.unshift(edge);
    current = edge.to === current ? edge.from : edge.to;
  }
  return steps;
}
