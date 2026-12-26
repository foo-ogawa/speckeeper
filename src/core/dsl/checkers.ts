/**
 * Core DSL — Coverage checkers
 *
 * External sources are checked by the global scanner (src/core/global-scanner.ts).
 */
import type { CoverageChecker, CoverageResult } from '../model.js';

/**
 * Coverage rate (%) of the built-in coverage checks. It is not rounded, so that a
 * threshold sees every uncovered item; 100 when there is nothing to cover.
 */
// @implements CHECK-607
export function coveragePercentOf(covered: number, total: number): number {
  return total > 0 ? (covered * 100) / total : 100;
}

// ---------------------------------------------------------------------------
// Relation-based coverage checker
// ---------------------------------------------------------------------------

// @implements COMMON-107, CHECK-604
export interface RelationCoverageConfig {
  targetModel: string;
  description: string;
  relationType?: string;
  targetPrefix?: string;
}

/** A coverage checker that counts the specs of another model that the relations of the specs of this model name. */
// @implements COMMON-107, CHECK-604
export function relationCoverage<T extends { id: string; relations?: Array<{ type: string; target: string }> }>(
  config: RelationCoverageConfig,
): CoverageChecker<T> {
  return {
    targetModel: config.targetModel,
    description: config.description,
    check: (specs, registry): CoverageResult => {
      const targets = registry[config.targetModel];
      if (!targets) {
        throw new Error(
          `relationCoverage: targetModel "${config.targetModel}" is neither a registered model nor a model of the specs`,
        );
      }

      const allTargetIds = new Set<string>();
      const targetDescriptions = new Map<string, string>();
      for (const t of targets.values() as IterableIterator<{ id: string; name?: string; description?: string }>) {
        if (config.targetPrefix && !t.id.startsWith(config.targetPrefix)) continue;
        allTargetIds.add(t.id);
        targetDescriptions.set(t.id, t.name ?? t.description ?? t.id);
      }

      const coveredIds = new Set<string>();
      for (const spec of specs) {
        if (!spec.relations) continue;
        for (const rel of spec.relations) {
          if (config.relationType && rel.type !== config.relationType) continue;
          if (allTargetIds.has(rel.target)) coveredIds.add(rel.target);
        }
      }

      const coveredItems: CoverageResult['coveredItems'] = [];
      const uncoveredItems: CoverageResult['uncoveredItems'] = [];
      for (const id of allTargetIds) {
        const desc = targetDescriptions.get(id);
        if (coveredIds.has(id)) {
          coveredItems.push({ id, description: desc });
        } else {
          uncoveredItems.push({ id, description: desc });
        }
      }

      const total = allTargetIds.size;
      const covered = coveredItems.length;
      const coveragePercent = coveragePercentOf(covered, total);

      return { total, covered, uncovered: total - covered, coveragePercent, coveredItems, uncoveredItems };
    },
  };
}
