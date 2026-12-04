/**
 * Requirement Model Definition
 */
import { z } from 'zod';
import { Model, RelationSchema } from '../../src/core/model.ts';
import type { LintRule, Exporter, CoverageChecker, ModelLevel } from '../../src/core/model.ts';
import { arrayMinLength, childIdFormat, requireField, relationCoverage } from '../../src/core/dsl/index.ts';

// ============================================================================
// Schema Definition
// ============================================================================

export const RequirementTypeSchema = z.enum([
  'functional',
  'non-functional',
  'constraint',
]);

/**
 * Example/Sample schema
 */
export const RequirementExampleSchema = z.object({
  /** Sample language (typescript, bash, mermaid, etc.) */
  language: z.string().optional(),
  /** Sample code */
  code: z.string(),
  /** Sample description */
  description: z.string().optional(),
});

/**
 * Acceptance Criteria Schema
 * ID is parent requirement ID with sequence number (e.g., FR-101-01, FR-101-02)
 */
export const AcceptanceCriteriaSchema = z.object({
  /** Acceptance criteria ID (e.g., FR-101-01) */
  id: z.string(),
  /** Acceptance criteria description */
  description: z.string(),
  /** Verification method (optional) */
  verificationMethod: z.enum(['test', 'review', 'demo', 'inspection']).optional(),
});

export const RequirementSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  type: RequirementTypeSchema,
  priority: z.enum(['must', 'should', 'could']),
  rationale: z.string().optional(),
  acceptanceCriteria: z.array(AcceptanceCriteriaSchema).min(1),
  category: z.string().optional(),
  /** Parent requirement ID (for hierarchy) */
  parentId: z.string().optional(),
  /** Usage examples/samples */
  examples: z.array(RequirementExampleSchema).optional(),
  /** Supplementary information (tables, lists, additional notes) */
  notes: z.string().optional(),
  /** References to related external documents */
  seeAlso: z.array(z.object({
    label: z.string(),
    href: z.string(),
  })).optional(),
  /** Inter-model relation */
  relations: z.array(RelationSchema).optional(),
});

// ============================================================================
// Type Export
// ============================================================================

export type RequirementType = z.infer<typeof RequirementTypeSchema>;
export type AcceptanceCriteria = z.infer<typeof AcceptanceCriteriaSchema>;
export type Requirement = z.input<typeof RequirementSchema>;

// ============================================================================
// Model Class
// ============================================================================

class RequirementModelBase extends Model<typeof RequirementSchema> {
  readonly id: string = 'requirement';
  readonly name: string = 'Requirement';
  readonly idPrefix: string = 'REQ';
  readonly schema = RequirementSchema;
  readonly description: string = 'Defines requirements';
  protected modelLevel: ModelLevel = 'L1';

  protected lintRules: LintRule<Requirement>[] = [
    arrayMinLength<Requirement>('acceptanceCriteria', 1),
    childIdFormat<Requirement>('acceptanceCriteria', 'id'),
    {
      id: 'req-id-format',
      severity: 'warning',
      message: 'Requirement ID should follow naming convention ({PREFIX}-NNN or {PREFIX}-NNNN)',
      check: (spec) => !new RegExp(`^${this.idPrefix}-\\d{3,4}$`).test(spec.id),
    },
    requireField<Requirement>('rationale', 'info'),
  ];

  protected exporters: Exporter<Requirement>[] = this.createExporters('design/requirements.md');

  protected createExporters(outputFile: string): Exporter<Requirement>[] {
    return [
      {
        format: 'markdown',
        index: (specs) => {
          const lines: string[] = [];
          lines.push('# Requirements');
          lines.push('');
          const byType = new Map<string, Requirement[]>();
          for (const spec of specs) {
            const list = byType.get(spec.type) || [];
            list.push(spec);
            byType.set(spec.type, list);
          }
          const typeLabels: Record<string, string> = {
            'functional': 'Functional Requirements',
            'non-functional': 'Non-Functional Requirements',
            'constraint': 'Constraints',
          };
          for (const [type, typeSpecs] of Array.from(byType.entries())) {
            lines.push(`## ${typeLabels[type] || type}`);
            lines.push('');
            lines.push('| ID | Name | Priority | Category |');
            lines.push('|----|------|----------|----------|');
            for (const spec of typeSpecs) {
              lines.push(`| ${spec.id} | ${spec.name} | ${spec.priority} | ${spec.category || '-'} |`);
            }
            lines.push('');
          }
          lines.push('---');
          lines.push('');
          for (let i = 0; i < specs.length; i++) {
            const spec = specs[i];
            lines.push(`## ${spec.id}: ${spec.name}`);
            lines.push('');
            lines.push(`**Type**: ${spec.type} | **Priority**: ${spec.priority} | **Category**: ${spec.category || '-'}`);
            lines.push('');
            lines.push(spec.description);
            lines.push('');
            if (spec.rationale) {
              lines.push('### Rationale');
              lines.push('');
              lines.push(spec.rationale);
              lines.push('');
            }
            lines.push('### Acceptance Criteria');
            lines.push('');
            for (const ac of spec.acceptanceCriteria) {
              const method = ac.verificationMethod ? ` [${ac.verificationMethod}]` : '';
              lines.push(`- **${ac.id}**: ${ac.description}${method}`);
            }
            if (i < specs.length - 1) {
              lines.push('');
              lines.push('---');
              lines.push('');
            }
          }
          return lines.join('\n');
        },
        outputFile,
      },
    ];
  }

  protected coverageChecker: CoverageChecker<Requirement> | undefined = relationCoverage<Requirement>({
    targetModel: 'usecase',
    description: 'Verifies UseCases are satisfied by Requirements',
    relationType: 'satisfies',
    targetPrefix: 'UC-',
  });

}

class FunctionalRequirementModel extends RequirementModelBase {
  readonly id = 'functional-requirement';
  readonly name = 'Functional Requirement';
  readonly idPrefix = 'FR';
  readonly description = 'Defines functional requirements';
  protected exporters = this.createExporters('design/functional-requirements.md');
}

class NonFunctionalRequirementModel extends RequirementModelBase {
  readonly id = 'nonfunctional-requirement';
  readonly name = 'Non-Functional Requirement';
  readonly idPrefix = 'NFR';
  readonly description = 'Defines non-functional requirements (quality attributes)';
  protected coverageChecker = undefined;
  protected exporters = this.createExporters('design/nonfunctional-requirements.md');
}

class ConstraintModel extends RequirementModelBase {
  readonly id = 'constraint';
  readonly name = 'Constraint';
  readonly idPrefix = 'CR';
  readonly description = 'Defines constraints';
  protected coverageChecker = undefined;
  protected exporters = this.createExporters('design/constraints.md');
}

export { RequirementModelBase as RequirementModel, FunctionalRequirementModel, NonFunctionalRequirementModel, ConstraintModel };

/** Registry keys of every requirement model that carries acceptanceCriteria */
export const REQUIREMENT_MODEL_IDS = [
  FunctionalRequirementModel.instance.id,
  NonFunctionalRequirementModel.instance.id,
  ConstraintModel.instance.id,
] as const;

