/**
 * The names that the entries of the package have exported since 0.21.1.
 *
 * Test design:
 *  - Question: do the entries still export every name that 0.21.1 exported? Source: the design item COMPATIBILITY-010. Method: the type
 *    checker of TypeScript lists the exports of the source of each entry, the types included. Criterion: no name of the record below is
 *    missing, and none that was a value is only a type.
 *  - Question: do the functions that judge relations and references give the results of 0.21.1? Source: COMPATIBILITY-010. Method: calls
 *    with every relation type and pair of levels, with cycles, and with a registry. Criterion: the results that 0.21.1 returned, with the
 *    kind of each violation, which is read from the wording of the check of lint.
 */
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  checkReferenceIntegrity,
  detectCycles,
  RELATION_CONSTRAINTS,
  registerModelDefinition,
  registerModelInstance,
  resetModelRegistry,
  resolveReference,
  validateRelationLevel,
} from '../../src/index.js';
import type { ModelLevel, RelationType } from '../../src/index.js';

/** The names that 0.21.1 exported, by entry: the values, then the types */
const released: Record<string, { source: string; values: string; types: string }> = {
  '.': {
    source: 'src/index.ts',
    values: `
      CheckErrorSchema CheckResultSchema CheckWarningSchema ConcretizationSlotSchema ConcretizationSlotsFieldSchema ID_PATTERNS
      LinkSchema LintIssueSchema Model PhaseSchema PrioritySchema RELATION_CONSTRAINTS RELATION_TYPES ReferenceDefinitionSchema
      RelationSchema RelationsFieldSchema batchWriteFiles buildRegistryFromConfig checkBatchDrift checkExternalSsot checkFileDrift
      checkReferenceIntegrity computeHash createAPIRefId createActorId createBatchRefId createBoundaryId createComponentId
      createDTORequirementId createEntityId createErrorCaseId createEventRequirementId createFormId createIaCRefId createLayerId
      createLintRule createMarkdownExporter createMermaidExporter createProcessFlowId createRelationId createRequirementId createRuleId
      createScreenId createStateId createTableRefId createTermId createTransitionId createUIComponentId createUseCaseId defineConfig
      defineModel defineReviewOutput defineSpecs detectCycles ensureDir exportAllModels exportMarkdown exportMermaid findConfigFile
      findDefinitionFiles findFiles findModelTypeFromConfig findTypeScriptFiles generateDocsPath generateSpecsPath getAllInstances
      getAllModelDefinitions getAllModelInstances getGlobalModelRegistry getLevelIndex getModelDefinition getModelInstance
      getModelRegistryStats getPhaseIndex getSpecsFromConfig inferModelIdFromSpecId isSlotUnresolved lintAllModels lintModel loadConfig
      loadYamlDir loadYamlSpecs mergeSpecs registerModelDefinition registerModelDefinitions registerModelInstance relationsContext
      resetModelInstances resetModelRegistry resolveReference traverseReferenceGraph validateRelationLevel writeFile writeJsonFile
    `,
    types: `
      APIRefId ActorId BaseModelInstance BatchRefId BatchWriteResult BoundaryId CheckContext CheckError CheckResult CheckWarning
      ComponentId ConcretizationSlot ContextProvider ContextResult CoverageChecker CoverageResult DDLValidationMapping DTORequirementId
      DeepValidationConfig DeepValidationRule DriftResult EntityId ErrorCaseId EventRequirementId ExportContext Exporter
      ExternalChecker ExternalConstraint ExternalSsotPaths FormId IaCRefId InferModelType JsonSchemaExporter LayerId Link LintContext
      LintIssue LintResult LintRule LoadedConfig LookupKeyConfig MarkdownExporter MergedDesign MermaidExporter MetaModelConfig
      MetaModelRegistry ModelDefinition ModelDefinitionInput ModelLevel ModelRegistrySchema OpenAPIValidationMapping Phase Priority
      ProcessFlowId ReachedSpec ReferenceDefinition ReferenceDirection ReferenceGraph ReferenceGraphEdge ReferenceGraphNode Relation
      RelationId RelationValidationError RelationsContextOptions RenderContext Renderer RequirementId ResolvedSpeckeeperConfig
      ReviewAdapterName ReviewCheck ReviewConfigInput ReviewFinding ReviewGateConfig ReviewGateSeverity ReviewModelClass
      ReviewOutputDefinition ReviewPrompt ReviewRegistry ReviewRule ReviewTarget RuleId ScanReporter ScreenId Severity SourceConfig
      SourceMatch SourceScanner SpecEntry SpecModule SpeckeeperConfig SpeckeeperConfigInput StateId TableRefId TermId TransitionId
      UIComponentId UseCaseId ValidationError ValidationResult WriteResult
    `,
  },
  './dsl': {
    source: 'src/core/dsl/index.ts',
    values: `
      ImplementsRelationSchema VerifiedByRelationSchema annotationScanner apiRefSchema arrayMinLength baseSpecSchema batchRefSchema
      childIdFormat createAnnotationScanner ddlScanner externalRefSchema externalRefSourceSchema findTestFiles iacRefSchema idFormat
      isTypeContainedBy markdownExporter openapiScanner parseTestResults relationCoverage requireField runDeepValidation runGlobalScan
      tableRefSchema verifyTests
    `,
    types: `
      APIRef BaseSpec BatchRef ExternalRef ExternalRefSource GlobalScanMatch GlobalScanOutput GlobalScanResult IaCRef
      ImplementsRelation LookupKeyMap MarkdownExporterConfig ScanDiagnostic TableRef TestCasePatternInput TestResultSummary
      TestVerificationInput TestVerificationResult VerifiedByRelation
    `,
  },
  './insight-provider': {
    source: 'src/external/insight-provider.ts',
    values: `
      SpeckeeperInsightProvider createSpeckeeperInsightProvider filterInsight findRelationLocation
    `,
    types: `
      RelationLocation
    `,
  },
  './ssot': {
    source: 'src/ssot/index.ts',
    values: `
      ResolveError checkValue directorySource generate helperOperations impact loadInstances memorySource originOf resolveInstance
      validate
    `,
    types: `
      CheckResult CheckViolation CheckedViolation Config EntryKind GenerateOptions GenerateReport ImpactOptions ImpactReport
      InstanceDocument MemorySource Mount Origin PrecompiledTemplates ResolvedInstanceFile RuntimeOptions Severity SourceOptions
      SpecSource ValidateOptions ValidateReport
    `,
  },
};

// @verifies COMPATIBILITY-010-01, NFR-011-01
describe('COMPATIBILITY-010-01: the names that 0.21.1 exported', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const names = (text: string) => text.split(/\s+/).filter(Boolean);

  it('are exported by the same entry, a value as a value', () => {
    const program = ts.createProgram(Object.values(released).map(({ source }) => root + source), {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      allowImportingTsExtensions: true,
      noEmit: true,
      types: [],
    });
    const checker = program.getTypeChecker();

    for (const [entry, { source, values, types }] of Object.entries(released)) {
      const exported = new Map(checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(root + source)!)!).map((symbol) => {
        const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
        return [symbol.name, (target.flags & ts.SymbolFlags.Value) !== 0];
      }));
      expect(names(values).filter((name) => exported.get(name) !== true), `values of ${entry}`).toEqual([]);
      expect(names(types).filter((name) => !exported.has(name)), `types of ${entry}`).toEqual([]);
    }
  }, 60_000);
});

const LEVELS: ModelLevel[] = ['L0', 'L1', 'L2', 'L3'];

// @verifies COMPATIBILITY-010-02, IMPACT-701-04, IMPACT-701-05, NFR-011-01
describe('COMPATIBILITY-010-02: validateRelationLevel and RELATION_CONSTRAINTS', () => {
  it('gives the constraints of every relation type', () => {
    expect(Object.entries(RELATION_CONSTRAINTS)).toEqual([
      ['implements', { allowedTargetLevels: ['L1'], levelRule: 'source>target', propagation: 'forward' }],
      ['satisfies', { allowedTargetLevels: ['L0', 'L1'], levelRule: 'source>=target', propagation: 'backward' }],
      ['refines', { allowedTargetLevels: ['L0', 'L1'], levelRule: 'source>target', propagation: 'backward' }],
      ['verifies', { allowedTargetLevels: ['L0', 'L1'], levelRule: 'any', propagation: 'backward' }],
      ['dependsOn', { levelRule: 'source>=target', propagation: 'backward' }],
      ['uses', { levelRule: 'any', propagation: 'backward' }],
      ['includes', { levelRule: 'same', propagation: 'backward' }],
      ['traces', { levelRule: 'any', propagation: 'both' }],
      ['verifiedBy', { allowedTargetLevels: ['L2', 'L3'], levelRule: 'any', propagation: 'backward' }],
      ['relatedTo', { levelRule: 'any', propagation: 'both' }],
    ]);
  });

  it('names the kind and the problem of each violation, with the relation it was given', () => {
    const relation = (type: RelationType) => ({ type, target: 'B-001', description: 'why' });
    const cases: Array<[ModelLevel, RelationType, ModelLevel, 'target_level_violation' | 'level_violation', string]> = [
      ['L3', 'implements', 'L3', 'target_level_violation', `'implements' relation target must be L1, but target is L3`],
      ['L1', 'verifiedBy', 'L1', 'target_level_violation', `'verifiedBy' relation target must be L2 or L3, but target is L1`],
      ['L1', 'refines', 'L1', 'level_violation', `'refines' requires source (L1) to be more concrete than target (L1)`],
      ['L1', 'dependsOn', 'L2', 'level_violation', `'dependsOn' requires source (L1) to be same or more concrete than target (L2)`],
      ['L1', 'includes', 'L2', 'level_violation', `'includes' requires source (L1) and target (L2) to be same level`],
    ];
    for (const [source, type, target, kind, message] of cases) {
      const given = relation(type);
      const error = validateRelationLevel(source, 'A-001', given, target);
      expect(error).toEqual({ type: kind, message, relation: given, sourceId: 'A-001' });
      expect(error!.relation).toBe(given);
    }
  });

  it('judges every relation type between every pair of levels by its constraints', () => {
    for (const [type, { allowedTargetLevels, levelRule }] of Object.entries(RELATION_CONSTRAINTS) as Array<[RelationType, (typeof RELATION_CONSTRAINTS)[RelationType]]>) {
      for (const [s, source] of LEVELS.entries()) {
        for (const [t, target] of LEVELS.entries()) {
          const holds = { 'source>target': s > t, 'source>=target': s >= t, same: s === t, any: true }[levelRule];
          const expected = allowedTargetLevels && !allowedTargetLevels.includes(target) ? 'target_level_violation' : holds ? undefined : 'level_violation';
          expect(validateRelationLevel(source, 'A-001', { type, target: 'B-001' }, target)?.type, `${type} ${source} -> ${target}`).toBe(expected);
        }
      }
    }
  });

  it('reports a self-reference at any level and of any type, and nothing else without both levels', () => {
    for (const type of ['relatedTo', 'refines', 'unknown'] as RelationType[]) {
      expect(validateRelationLevel(undefined, 'A-001', { type, target: 'A-001' }, 'L1')).toEqual({
        type: 'self_reference',
        message: 'Self-reference is not allowed: A-001 → A-001',
        relation: { type, target: 'A-001' },
        sourceId: 'A-001',
      });
      expect(validateRelationLevel(undefined, 'A-001', { type, target: 'B-001' }, 'L1')).toBeNull();
      expect(validateRelationLevel('L1', 'A-001', { type, target: 'B-001' }, undefined)).toBeNull();
    }
    expect(() => validateRelationLevel('L1', 'A-001', { type: 'unknown' as RelationType, target: 'B-001' }, 'L1')).toThrow(TypeError);
  });
});

// @verifies COMPATIBILITY-010-02, LINT-401-04, NFR-011-01
describe('COMPATIBILITY-010-02: detectCycles', () => {
  const rel = (sourceId: string, targetId: string, type: RelationType = 'dependsOn') => ({ sourceId, targetId, type });

  it('returns no error for an acyclic relation graph', () => {
    expect(detectCycles([])).toEqual([]);
    expect(detectCycles([rel('FR-001', 'UC-001'), rel('UC-001', 'TERM-001'), rel('FR-002', 'UC-001')])).toEqual([]);
  });

  it('gives one error for each relation that closes a cycle, in the order of the walk', () => {
    expect(detectCycles([
      rel('FR-003', 'FR-001'),
      rel('FR-001', 'FR-002', 'uses'),
      rel('FR-002', 'FR-001', 'refines'),
      rel('FR-002', 'FR-004'),
      rel('FR-004', 'FR-005'),
      rel('FR-005', 'FR-004', 'includes'),
      rel('FR-006', 'FR-006'),
    ])).toEqual([
      { type: 'cycle_detected', message: 'Circular reference detected: FR-001 → FR-002 → FR-001', relation: { type: 'refines', target: 'FR-001' }, sourceId: 'FR-002' },
      { type: 'cycle_detected', message: 'Circular reference detected: FR-004 → FR-005 → FR-004', relation: { type: 'includes', target: 'FR-004' }, sourceId: 'FR-005' },
      { type: 'cycle_detected', message: 'Circular reference detected: FR-006 → FR-006', relation: { type: 'dependsOn', target: 'FR-006' }, sourceId: 'FR-006' },
    ]);
  });

  it('follows the relations that link both ways, and names the last type of a relation given twice', () => {
    expect(detectCycles([rel('A', 'B', 'traces'), rel('B', 'A', 'uses'), rel('B', 'A', 'relatedTo')])).toEqual([
      { type: 'cycle_detected', message: 'Circular reference detected: A → B → A', relation: { type: 'relatedTo', target: 'A' }, sourceId: 'B' },
    ]);
  });
});

// @verifies COMPATIBILITY-010-02, NFR-011-01
describe('COMPATIBILITY-010-02: the references of the model registry', () => {
  afterEach(() => resetModelRegistry());

  function register() {
    const schema = z.looseObject({ id: z.string() });
    registerModelDefinition({ id: 'user', name: 'User', description: '', schema, idPrefix: 'U' });
    registerModelDefinition({
      id: 'order', name: 'Order', description: '', schema, idPrefix: 'O',
      references: [
        { field: 'userId', targetModel: 'user', required: true },
        { field: 'watchers', targetModel: 'user', isArray: true },
        { field: 'store', targetModel: 'store' },
      ],
    });
    registerModelInstance('user', { id: 'U-1' });
    registerModelInstance('order', { id: 'O-1', userId: 'U-1', watchers: ['U-1', 'U-9'], note: 'U-1' });
    registerModelInstance('order', { id: 'O-2', watchers: [], store: 'S-1' });
  }

  it('resolves a reference to the instance, or to the instances of a list', () => {
    register();
    expect(resolveReference('order', 'O-1', 'userId')).toEqual({ id: 'U-1' });
    expect(resolveReference('order', 'O-1', 'watchers')).toEqual([{ id: 'U-1' }, undefined]);
    for (const [model, id, field] of [['order', 'O-1', 'note'], ['order', 'O-1', 'store'], ['order', 'O-2', 'store'], ['order', 'O-9', 'userId'], ['user', 'U-1', 'id'], ['none', 'U-1', 'id']]) {
      expect(resolveReference(model, id, field), `${model} ${id} ${field}`).toBeUndefined();
    }
  });

  it('lists the missing targets and the required references without a value', () => {
    expect(checkReferenceIntegrity()).toEqual([]);
    register();
    expect(checkReferenceIntegrity()).toEqual([
      { modelId: 'order', instanceId: 'O-1', field: 'watchers', targetModel: 'user', missingIds: ['U-9'] },
      { modelId: 'order', instanceId: 'O-2', field: 'userId', targetModel: 'user', missingIds: ['(required but not provided)'] },
      { modelId: 'order', instanceId: 'O-2', field: 'store', targetModel: 'store', missingIds: ['S-1'] },
    ]);
  });
});
