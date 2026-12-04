/**
 * Artifact Model Definition
 * 
 * Defines artifacts managed by speckeeper (SSOT/human-readable/machine-readable)
 */
import { z } from 'zod';
import { Model } from '../../src/core/model.ts';
import type { LintRule, Exporter, ModelLevel } from '../../src/core/model.ts';
import { requireField } from '../../src/core/dsl/index.ts';

// ============================================================================
// Schema Definition
// ============================================================================

export const ArtifactCategorySchema = z.enum(['ssot', 'human-readable', 'machine-readable', 'implementation']);

export const ArtifactSchema = z.object({
  id: z.string().regex(/^ART-\d+$/, 'Artifact ID must match pattern ART-XXX'),
  name: z.string().min(1, 'Name is required'),
  category: ArtifactCategorySchema,
  location: z.string().min(1, 'Location is required'),
  purpose: z.string().min(1, 'Purpose is required'),
  driftTarget: z.boolean().default(false),
  generatedFrom: z.string().optional(),
});

// ============================================================================
// Type Export (for specification authors)
// ============================================================================

export type Artifact = z.infer<typeof ArtifactSchema>;
export type ArtifactCategory = z.infer<typeof ArtifactCategorySchema>;

// ============================================================================
// Model Class (for CLI internal use)
// ============================================================================

class ArtifactModel extends Model<typeof ArtifactSchema> {
  readonly id = 'artifact';
  readonly name = 'Artifact';
  readonly idPrefix = 'ART';
  readonly schema = ArtifactSchema;
  readonly description = 'Defines artifacts (docs/, specs/)';
  protected modelLevel: ModelLevel = 'L3';

  protected lintRules: LintRule<Artifact>[] = [
    requireField<Artifact>('purpose', 'error'),
    {
      id: 'artifact-id-format',
      severity: 'error',
      message: 'Artifact ID should follow naming convention (ART-XXX)',
      check: (spec) => !/^ART-\d+$/.test(spec.id),
    },
    {
      id: 'artifact-generated-from-valid',
      severity: 'warning',
      message: 'Generated artifacts should reference a valid source',
      check: (spec) => !!(spec.generatedFrom && !spec.generatedFrom.startsWith('ART-')),
    },
  ];

  protected exporters: Exporter<Artifact>[] = [
    {
      format: 'markdown',
      index: (specs) => {
        const lines: string[] = [];
        lines.push('# Artifacts');
        lines.push('');

        const categoryLabels: Record<string, string> = {
          'ssot': 'SSOT (Single Source of Truth)',
          'human-readable': 'Human-readable artifacts',
          'machine-readable': 'Machine-readable artifacts',
          'implementation': 'Implementation code',
        };

        const byCategory = new Map<string, Artifact[]>();
        for (const spec of specs) {
          const list = byCategory.get(spec.category) || [];
          list.push(spec);
          byCategory.set(spec.category, list);
        }

        for (const [category, categorySpecs] of Array.from(byCategory.entries())) {
          lines.push(`## ${categoryLabels[category] || category}`);
          lines.push('');
          lines.push('| ID | Name | Location | Purpose | Drift Target |');
          lines.push('|----|------|----------|---------|--------------|');
          for (const spec of categorySpecs) {
            lines.push(`| ${spec.id} | ${spec.name} | \`${spec.location}\` | ${spec.purpose} | ${spec.driftTarget ? 'Yes' : 'No'} |`);
          }
          lines.push('');
        }

        lines.push('---');
        lines.push('');

        for (const [, categorySpecs] of Array.from(byCategory.entries())) {
          for (const spec of categorySpecs) {
            lines.push(`## ${spec.id}: ${spec.name}`);
            lines.push('');
            lines.push(`**Category**: ${spec.category} | **Location**: \`${spec.location}\` | **Drift Target**: ${spec.driftTarget ? 'Yes' : 'No'}`);
            if (spec.generatedFrom) {
              lines.push(`**Generated From**: ${spec.generatedFrom}`);
            }
            lines.push('');
            lines.push('### Purpose');
            lines.push('');
            lines.push(spec.purpose);
            lines.push('');
            lines.push('---');
            lines.push('');
          }
        }
        return lines.join('\n').replace(/\n---\n\n$/, '\n');
      },
      outputFile: 'design/artifacts.md',
    },
  ];
}

// Singleton instance
export { ArtifactModel };
// ============================================================================
// Category Labels Export
// ============================================================================

export const categoryLabels: Record<ArtifactCategory, string> = {
  'ssot': 'SSOT',
  'human-readable': 'Human-readable artifacts',
  'machine-readable': 'Machine-readable artifacts',
  'implementation': 'Implementation code',
};

// ============================================================================
// Helper Functions (for specification instance operations)
// ============================================================================

export function getArtifactsByCategory(artifacts: Artifact[], category: ArtifactCategory): Artifact[] {
  return artifacts.filter(a => a.category === category);
}

export function getGeneratedArtifacts(artifacts: Artifact[]): Artifact[] {
  return artifacts.filter(a => a.generatedFrom);
}

export function getDriftTargets(artifacts: Artifact[]): Artifact[] {
  return artifacts.filter(a => a.driftTarget);
}

export function getArtifactById(artifacts: Artifact[], id: string): Artifact | undefined {
  return artifacts.find(a => a.id === id);
}

// ============================================================================
// Validation Functions
// ============================================================================

import type { DirectoryEntry } from './directory-entry.ts';
import { getDirectoryByArtifact } from './directory-entry.ts';

export function validateArtifactDirectoryMapping(
  artifacts: Artifact[],
  directoryStructure: DirectoryEntry[]
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Check if each Artifact has a corresponding DirectoryEntry
  for (const artifact of artifacts) {
    const dir = getDirectoryByArtifact(directoryStructure, artifact.id);
    if (!dir) {
      errors.push(`Artifact '${artifact.id}' has no corresponding DirectoryEntry`);
    } else if (!dir.path.startsWith(artifact.location.replace(/\/$/, ''))) {
      errors.push(`Artifact '${artifact.id}' location '${artifact.location}' does not match DirectoryEntry path '${dir.path}'`);
    }
  }
  
  // Check if root DirectoryEntry has artifactId set
  for (const dir of directoryStructure) {
    if (!dir.artifactId) {
      errors.push(`Root DirectoryEntry '${dir.id}' (${dir.path}) has no artifactId`);
    } else {
      const artifact = getArtifactById(artifacts, dir.artifactId);
      if (!artifact) {
        errors.push(`DirectoryEntry '${dir.id}' references non-existent Artifact '${dir.artifactId}'`);
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}
