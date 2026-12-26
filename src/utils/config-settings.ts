/**
 * The form of the speckeeper config: its fields, and the values of those that say how the checks run (`sources`, `lint`, `coverage`, `review`
 * and `ssot`). The code of the user in it (models, specs, scanners, context providers and outputs of a review) is not looked into.
 */
import type { SourceConfig } from '../core/config-api.js';
import { FRAGMENT_LANGUAGES } from '../core/fragments/types.js';
import type {
  Asked, CoverageSettings, FragmentGlobs, ItemFileGlobs, RigorSettings, SsotSettings, TestResultFiles, VerificationPolicy, VerificationSettings,
} from '../core/ssot-specs.js';
import type { ReviewCheck, ReviewConfigInput, ReviewGateConfig, ReviewRule } from '../review/types.js';
import { PhaseSchema } from '../types/common.js';
import type { SpeckeeperConfig } from './config-loader.js';
import { settingErrors, type SettingShape } from './setting-shape.js';

/** The form of each field of `T` */
// @implements CONFIG-1
type FieldsOf<T> = Record<keyof T, SettingShape>;
// @implements CONFIG-1
type LintSettings = NonNullable<SpeckeeperConfig['lint']>;

// @implements CONFIG-1
const STRINGS: SettingShape = { list: 'string' };
// @implements CONFIG-1
const SEVERITY: SettingShape = { in: ['error', 'warning', 'info'] };
// @implements CONFIG-1
const GATE_SEVERITY: SettingShape = { in: ['error', 'warning', 'off'] };
// @implements CONFIG-1
const MODEL_CLASS: SettingShape = { in: ['fast', 'standard', 'thinking'] };
// @implements CONFIG-1
const PROMPT: SettingShape = { oneOf: ['string', { fields: { file: 'string' } }] };

/** The types of the sources that speckeeper reads itself; a source of another type has its `scanner` */
// @implements CONFIG-1, CHECK-1016
export const SOURCE_TYPES = ['openapi', 'ddl', 'annotation'] as const;

// @implements CONFIG-1
const SOURCE: SettingShape = {
  fields: {
    type: 'string',
    paths: STRINGS,
    exclude: STRINGS,
    relation: { in: ['implements', 'verifiedBy'] },
    contentPatterns: { list: 'regexp' },
    scanner: 'any',
  } satisfies FieldsOf<SourceConfig>,
};

/** The fields that no part of speckeeper read, which are removed, by the place they had: a config that still has one is told to delete it */
// @implements CONFIG-1
const REMOVED = {
  config: ['srcDir', 'requirementsDir', 'usecasesDir', 'build'],
  lint: ['architecture', 'conceptModel', 'screen'],
  phaseGate: ['strictMode'],
};

// @implements CONFIG-1
const LINT: SettingShape = {
  fields: {
    phaseGate: { fields: { currentPhase: { in: PhaseSchema.options } } satisfies FieldsOf<NonNullable<LintSettings['phaseGate']>>, removed: REMOVED.phaseGate },
  } satisfies FieldsOf<LintSettings>,
  removed: REMOVED.lint,
};

// @implements CONFIG-1
const REVIEW: SettingShape = {
  fields: {
    checks: {
      list: {
        fields: {
          id: 'string',
          description: 'string',
          select: 'function',
          context: 'any',
          prompt: PROMPT,
          rules: { list: { fields: { code: 'string', severity: SEVERITY, description: 'string' } satisfies FieldsOf<ReviewRule> } },
          output: 'any',
          modelClass: MODEL_CLASS,
          verify: { fields: { prompt: PROMPT, modelClass: MODEL_CLASS } satisfies FieldsOf<NonNullable<ReviewCheck['verify']>> },
        } satisfies FieldsOf<ReviewCheck>,
      },
    },
    contextProviders: { list: 'any' },
    dir: 'string',
    adapter: { in: ['claude', 'openai', 'gemini', 'mock'] },
    allowApiKey: 'boolean',
    timeoutSeconds: 'number',
    claudeExecutable: 'string',
    gate: {
      fields: { stale: GATE_SEVERITY, openFindings: GATE_SEVERITY, blocking: { list: SEVERITY }, judgeChange: { in: ['ignore', 'warning', 'stale'] } } satisfies FieldsOf<ReviewGateConfig>,
    },
  } satisfies FieldsOf<ReviewConfigInput>,
};

/** The one form of a line of the roles of files: its globs and the IDs that its files belong to */
// @implements CONFIG-1
const ITEM_FILES: SettingShape = { fields: { files: STRINGS, items: STRINGS } satisfies FieldsOf<ItemFileGlobs>, required: ['files', 'items'] };

// @implements CONFIG-1, COVER-14
const RESULT_FILES: SettingShape = {
  fields: {
    file: 'string',
    tests: STRINGS,
    testedCommit: 'string',
    testedArtifact: { fields: { sha256: 'string', file: 'string' }, required: ['sha256', 'file'] },
    testedState: 'string',
  } satisfies FieldsOf<TestResultFiles>,
  required: ['file', 'tests'],
};

/** What a part of the policy may ask for. Each asks for the tests: their results count for one state only, so none could be left out */
// @implements CONFIG-1, CONFORM-2
const asked = (...of: Asked[]): SettingShape => ({ list: { in: of }, holds: 'test' });
// @implements CONFIG-1, CONFORM-2
const VERIFICATION_FIELDS = {
  level: { in: ['recorded', 'signed', 'audited'] },
  policy: {
    fields: {
      // a change of what is audited itself is settled by no judgment of an impact, and the evidence of an audit does not hold the environment
      subject: asked('test', 'audit'), premises: asked('test', 'audit', 'impact'), data: asked('test', 'audit', 'impact'), environment: asked('test'), reading: asked('test', 'audit', 'impact'),
    } satisfies FieldsOf<VerificationPolicy>,
  },
} satisfies FieldsOf<VerificationSettings>;

/** The form of `ssot`: each field of `SsotSettings` */
// @implements CONFIG-1
const SSOT: SettingShape = {
  fields: {
    root: 'string',
    results: { list: { oneOf: ['string', RESULT_FILES] } },
    fragments: { list: { fields: { sources: STRINGS, tests: STRINGS, targets: { list: { in: FRAGMENT_LANGUAGES } } } satisfies FieldsOf<FragmentGlobs> } },
    files: { list: ITEM_FILES },
    generated: { list: ITEM_FILES },
    vendored: { list: ITEM_FILES },
    testSupport: { list: ITEM_FILES },
    testData: { list: ITEM_FILES },
    requireRequirementTrace: { oneOf: [{ is: true }, { fields: { enforce: { is: false }, reason: 'text' }, required: ['enforce', 'reason'], label: "{ enforce: false, reason: '<why>' }" }] },
    values: 'boolean',
    verification: { fields: VERIFICATION_FIELDS, required: ['level'], label: '{ level: recorded }, or the level signed or audited' },
    rigor: { value: { fields: { verification: { fields: VERIFICATION_FIELDS } } satisfies FieldsOf<RigorSettings> } },
    docs: STRINGS,
    requireUsecase: 'boolean',
    coverage: {
      fields: {
        mode: { in: ['markers', 'results'] },
        languageNames: { keys: FRAGMENT_LANGUAGES, value: { oneOf: ['string', { list: 'string' }] } },
        criteria: { in: ['error', 'count'] },
        evidence: { in: ['error', 'count'] },
      } satisfies FieldsOf<CoverageSettings>,
      required: ['mode'],
    },
  } satisfies FieldsOf<SsotSettings>,
};

/** The mistakes in the settings `ssot` */
// @implements CONFIG-1
export function ssotSettingsErrors(settings: unknown): string[] {
  const errors = settingErrors(settings, SSOT, 'ssot');
  if (errors.length > 0) return errors;
  const { results = [], rigor, verification } = settings as SsotSettings;
  // what the form of one field does not tell: a field that would do nothing without another one, or beside it
  if (rigor !== undefined && verification === undefined) errors.push('ssot.rigor is there without ssot.verification: write the level of the requirements that name none');
  results.forEach((entry, index) => {
    if (typeof entry === 'string' || entry.testedState === undefined) return;
    if (entry.testedCommit !== undefined) errors.push(`ssot.results[${index}] has testedCommit and testedState: write one of them`);
    if (verification === undefined) errors.push(`ssot.results[${index}] has testedState without ssot.verification, which gives the states`);
  });
  return errors;
}

/** The form of the config. Of a field that says nothing of how the checks run, only the name is looked at; the errors of `ssot` are those of `ssotSettingsErrors` */
// @implements CONFIG-1
const CONFIG: SettingShape = {
  fields: {
    projectName: 'any',
    version: 'any',
    designDir: 'any',
    docsDir: 'any',
    specsDir: 'any',
    sources: { list: SOURCE },
    lint: LINT,
    models: 'any',
    ssot: 'any',
    specs: 'any',
    review: REVIEW,
    coverage: { fields: { transitiveRelations: STRINGS, threshold: 'number' } satisfies FieldsOf<NonNullable<SpeckeeperConfig['coverage']>> },
  } satisfies FieldsOf<SpeckeeperConfig>,
  removed: REMOVED.config,
};

/** The sources that nothing reads: their type is none of `SOURCE_TYPES`, and they have no scanner. A list or a source of another form is told by its form */
// @implements CONFIG-1
function unreadSources(sources: unknown): string[] {
  return (Array.isArray(sources) ? (sources as unknown[]) : []).flatMap((source, index) => {
    if (source === null || typeof source !== 'object') return [];
    const { type, scanner } = source as { type?: unknown; scanner?: unknown };
    if (scanner || (SOURCE_TYPES as readonly unknown[]).includes(type)) return [];
    return [`sources[${index}].type is not one of ${SOURCE_TYPES.join(', ')}: write one of them, or give the source a scanner`];
  });
}

/** The mistakes in the settings of a config, each with the path of its field: a field that is not known, a value of another form than the field takes, and a source that nothing reads */
// @implements CONFIG-1
export function configErrors(config: object): string[] {
  const { sources, ssot } = config as { sources?: unknown; ssot?: unknown };
  return [...settingErrors(config, CONFIG, ''), ...unreadSources(sources), ...(ssot === undefined ? [] : ssotSettingsErrors(ssot))];
}
