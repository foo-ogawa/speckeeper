import { z } from 'zod';
import { ConcretizationSlotsFieldSchema, Model, RelationSchema } from 'speckeeper';
import type { CoverageChecker, DeepValidationConfig, Exporter, ExternalChecker, LintRule, LookupKeyConfig, ModelLevel } from 'speckeeper';

const RequirementSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  priority: z.enum(['must', 'should', 'could']),
  rationale: z.string().optional(),
  acceptanceCriteria: z.array(z.object({ id: z.string(), description: z.string(), verificationMethod: z.enum(['test', 'review']).optional() })).min(1),
  relations: z.array(RelationSchema).optional(),
});
type Requirement = z.infer<typeof RequirementSchema>;

class Requirements extends Model<typeof RequirementSchema> {
  readonly id = 'requirement';
  readonly name = 'Requirement';
  readonly idPrefix = 'REQ';
  readonly schema = RequirementSchema;
  readonly description = 'Requirements';
  protected modelLevel: ModelLevel = 'L1';
  protected lintRules: LintRule<Requirement>[] = [
    { id: 'req-priority-could', severity: 'warning', message: 'A requirement of priority could is reviewed later', check: (spec) => spec.priority === 'could' },
    { id: 'req-rationale', severity: 'info', message: 'A requirement should state its rationale', check: (spec) => !spec.rationale },
  ];
  protected exporters: Exporter<Requirement>[] = [
    {
      format: 'markdown',
      outputDir: 'requirements',
      filename: (spec) => spec.id,
      single: (spec) => `# ${spec.name}\n\n${spec.description}\n`,
      index: (specs) => `# Requirements\n\n${specs.map((spec) => `- ${spec.id}: ${spec.name}`).join('\n')}\n`,
    },
    { format: 'json', target: 'specs', outputFile: 'requirements.json', index: (specs) => JSON.stringify(specs.map((spec) => spec.id), null, 2) },
  ];
  protected coverageChecker: CoverageChecker<Requirement> = {
    targetModel: 'usecase',
    description: 'Use cases that a requirement satisfies',
    check: (specs, registry) => {
      const all = [...(registry['usecase']?.keys() ?? [])];
      const satisfied = new Set(specs.flatMap((spec) => (spec.relations ?? []).filter((r) => r.type === 'satisfies').map((r) => r.target)));
      const uncoveredItems = all.filter((id) => !satisfied.has(id)).map((id) => ({ id }));
      const covered = all.length - uncoveredItems.length;
      return { total: all.length, covered, uncovered: uncoveredItems.length, coveragePercent: all.length === 0 ? 100 : (covered / all.length) * 100, uncoveredItems };
    },
  };
}

const UseCaseSchema = z.object({ id: z.string(), name: z.string(), actor: z.string(), relations: z.array(RelationSchema).optional() });
type UseCase = z.infer<typeof UseCaseSchema>;

class UseCases extends Model<typeof UseCaseSchema> {
  readonly id = 'usecase';
  readonly name = 'UseCase';
  readonly idPrefix = 'UC';
  readonly schema = UseCaseSchema;
  readonly description = 'Use cases';
  protected modelLevel: ModelLevel = 'L0';
  protected lintRules: LintRule<UseCase>[] = [{ id: 'usecase-actor', severity: 'error', message: 'A use case needs an actor', check: (spec) => spec.actor === '' }];
}

const ApiSchema = z.object({ id: z.string(), operationId: z.string(), method: z.string(), path: z.string(), parameters: z.array(z.string()) });
type Api = z.infer<typeof ApiSchema>;

class Apis extends Model<typeof ApiSchema> {
  readonly id = 'api';
  readonly name = 'Api';
  readonly idPrefix = 'API';
  readonly schema = ApiSchema;
  readonly description = 'API operations';
  protected modelLevel: ModelLevel = 'L3';
  protected lookupKeys: LookupKeyConfig<Api> = { openapi: (spec) => spec.operationId };
  protected deepValidation: DeepValidationConfig<Api> = {
    openapi: { mapper: (spec) => ({ path: spec.path, method: spec.method, parameters: spec.parameters.map((name) => ({ name, in: 'query' })) }) },
  };
}

const TableSchema = z.object({ id: z.string(), tableName: z.string(), columns: z.array(z.string()), concretizationSlots: ConcretizationSlotsFieldSchema });
type Table = z.infer<typeof TableSchema>;

class Tables extends Model<typeof TableSchema> {
  readonly id = 'table';
  readonly name = 'Table';
  readonly idPrefix = 'TBL';
  readonly schema = TableSchema;
  readonly description = 'Tables';
  protected modelLevel: ModelLevel = 'L3';
  protected lookupKeys: LookupKeyConfig<Table> = { ddl: (spec) => spec.tableName };
  protected deepValidation: DeepValidationConfig<Table> = {
    ddl: { mapper: (spec) => ({ tableName: spec.tableName, columns: spec.columns.map((name) => ({ name })) }) },
  };
  protected externalChecker: ExternalChecker<Table> = {
    targetType: 'ddl',
    sourcePath: () => 'db/notes.json',
    check: (spec, data) => ({ success: true, errors: [], warnings: [{ message: `${spec.tableName}: ${(data as { note: string }).note}`, specId: spec.id }] }),
  };
}

export const RequirementModel = new Requirements();
export const UseCaseModel = new UseCases();
export const ApiModel = new Apis();
export const TableModel = new Tables();
