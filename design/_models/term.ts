/**
 * Term Model Definition
 */
import { z } from 'zod';
import { Model, RelationSchema } from '../../src/core/model.ts';
import type { LintRule, Exporter, ModelLevel } from '../../src/core/model.ts';
import { requireField } from '../../src/core/dsl/index.ts';

// ============================================================================
// Schema Definition
// ============================================================================

export const TermCategorySchema = z.enum([
  'business', 'technical', 'acronym', 'process', 'role',
  'status', 'entity', 'core', 'model', 'contract', 'integration',
]);

export const ChildTermSchema = z.object({
  term: z.string(),
  englishTerm: z.string().optional(),
  definition: z.string(),
});

export const TermSchema = z.object({
  id: z.string(),
  term: z.string(),
  englishTerm: z.string().optional(),
  definition: z.string(),
  category: TermCategorySchema,
  synonyms: z.array(z.object({
    term: z.string(),
    preferred: z.boolean().optional().default(false),
    context: z.string().optional(),
  })).optional().default([]),
  relatedTerms: z.array(z.string()).optional().default([]),
  relatedEntityId: z.string().optional(),
  abbreviation: z.string().optional(),
  expandedForm: z.string().optional(),
  translations: z.array(z.object({
    language: z.string(),
    term: z.string(),
    definition: z.string().optional(),
  })).optional().default([]),
  examples: z.array(z.string()).optional().default([]),
  deprecated: z.boolean().optional().default(false),
  deprecatedAlternative: z.string().optional(),
  tags: z.array(z.string()).optional(),
  children: z.array(ChildTermSchema).optional(),
  /** Inter-model relation */
  relations: z.array(RelationSchema).optional(),
});

// ============================================================================
// Type Export
// ============================================================================

export type TermCategory = z.infer<typeof TermCategorySchema>;
export type ChildTerm = z.infer<typeof ChildTermSchema>;
export type Term = z.input<typeof TermSchema>;

// ============================================================================
// Model Class
// ============================================================================

class TermModel extends Model<typeof TermSchema> {
  readonly id = 'term';
  readonly name = 'Term';
  readonly idPrefix = 'TERM';
  readonly schema = TermSchema;
  readonly description = 'Defines terms (glossary)';
  protected modelLevel: ModelLevel = 'L0';

  protected lintRules: LintRule<Term>[] = [
    requireField<Term>('definition', 'error'),
    {
      id: 'term-acronym-has-expanded-form',
      severity: 'warning',
      message: 'Acronym terms should have an expanded form',
      check: (spec) => spec.category === 'acronym' && !spec.expandedForm,
    },
  ];

  protected exporters: Exporter<Term>[] = [
    {
      format: 'markdown',
      index: (specs) => {
        const lines: string[] = [];
        lines.push('# Glossary');
        lines.push('');
        const sorted = [...specs].sort((a, b) => a.term.localeCompare(b.term));
        for (const spec of sorted) {
          lines.push(`- **${spec.term}**: ${spec.definition}`);
        }
        lines.push('');
        lines.push('---');
        lines.push('');
        for (let i = 0; i < sorted.length; i++) {
          const spec = sorted[i];
          lines.push(`## ${spec.id}: ${spec.term}`);
          lines.push('');
          lines.push(`**Category**: ${spec.category}`);
          if (spec.abbreviation) lines.push(`**Abbreviation**: ${spec.abbreviation}`);
          if (spec.expandedForm) lines.push(`**Expanded Form**: ${spec.expandedForm}`);
          lines.push('');
          lines.push('### Definition');
          lines.push('');
          lines.push(spec.definition);
          if (i < sorted.length - 1) {
            lines.push('');
            lines.push('---');
            lines.push('');
          }
        }
        return lines.join('\n');
      },
      outputFile: 'design/glossary.md',
    },
  ];
}

export { TermModel };
