/**
 * The Contracts that the package ships for other projects (ssot/standard).
 *
 * Test design:
 *  - Question: can a project that has only these Contracts (no other Contract, no Leaf) validate its requirements and terms, and do the checks of the
 *    relations still fail it? Source: the package ships ssot/standard and nothing else of ssot/. Method: a project with a copy of ssot/standard under
 *    node_modules passes (exit code 0), and each violation put into it is reported by the Behavior that guards it.
 *  - Question: do the shipped types of the trace (speckeeper.design-item, speckeeper.decision, speckeeper.explanation, their abstract parent
 *    speckeeper.trace-item, and speckeeper.external) and the use case accept a well-formed project, and fail each item that breaks a rule of its
 *    Contract? Source: ssot/standard/{trace-item,design-item,decision,explanation,external,usecase}.contract.yaml: a design item names where it is
 *    derived from (a design item derived from a requirement satisfies one or more requirements, one derived from a record or a standard has a
 *    basis) and the languages it applies to, a decision refines exactly one design item, an explanation describes requirements, design items,
 *    decisions, external items, use cases or terms, an external item has its source and version, dependsOnTargets has no cycle. Method: the same standalone project, once
 *    with one item of each type (passes), and once per rule with one item that breaks it. Criterion: exit code 1 and exactly the violations
 *    (Behavior, or the kind schema / identity / relation, with the Instance) of the broken rule; without the rule the project passes.
 *  - Question: does speckeeper.requirement require basis (with a record of the person who decided it) and confirmation, accept the optional fields
 *    kind and evidence (of an acceptance criterion), derived / derivedRationale and the verification method analysis, and reject a value outside an
 *    enum and an evidence that is no list of texts? Does an acceptance criterion take verificationMethods in place of verificationMethod and evidence?
 *    Source: ssot/standard/requirement.contract.yaml and acceptance-criterion.schema.yaml. Method and criterion as above.
 *  - Question: do a requirement, a design item and a decision accept a basis, and reject a basis whose kind is not listed, that has no note, or
 *    whose kind decision or standard has no ref (none may leave ref out)? Source: ssot/standard/basis.schema.yaml, which the three Contracts refer
 *    to. Method and criterion as above: the well-formed project holds a basis of each kind.
 *  - Question: do a use case and a term pass with only their meaningful fields (a use case: name, description, actor, main flow; a term: term,
 *    definition, category), with the requirements that satisfy a use case written on the side of the requirements only, and with level left out
 *    when the bindings apply the defaults of the Contracts? Source: ssot/standard/{usecase,term,requirement}.contract.yaml. Method: the minimal
 *    use case and term (which failed with eight and five schema violations before the change), and each meaningful field taken out. Criterion:
 *    exit code 0 with no violation; exit code 1 with the schema violation of the field taken out.
 *  - Question: is a requirement that only a design item satisfies or only an explanation describes no orphan, while one that nothing names is?
 *    Source: noOrphan of ssot/standard/element.contract.yaml with its relations from the items of the trace. Criterion: noOrphan is reported for
 *    exactly the Instances that nothing names.
 *  - Question: is a relation written once, in its <type>Targets, with relationNotes only for the relations that have a note, and does a note
 *    that disagrees with the <type>Targets of its type still fail? Source: relationNotesAgree of ssot/standard/element.contract.yaml (a note's
 *    type and target are those of a relation; a relation without a note is no error). Method: a requirement that satisfies a use case in
 *    satisfiesTargets only (it failed before the change), one with a note for one of its relations, and one with a note whose target is not
 *    in its <type>Targets or whose type is not known. Criterion: exit code 0 for the first two; relationNotesAgree with its reason for the last.
 *  - Question: does a field that the Contract of an item does not declare fail, while a field that a Contract of the project adds to a shipped
 *    Contract passes? Source: `additionalProperties: false` of the roots of the shipped Contracts (speckeeper.element, speckeeper.trace-item,
 *    speckeeper.external), which ssot-contracts merges with the properties of each child. Method: a misspelled field on an item of each
 *    shipped type (each passed before the change); a project Contract that extends speckeeper.functional-requirement with `owner`.
 *    Criterion: exactly the schema violation of the misspelled field; no error for the declared field, and the schema violation without the
 *    Contract of the project.
 */
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { stringify } from 'yaml';
import { loadSsotSpecs } from '../../src/core/ssot-specs.ts';
import { repoRoot, ssot, validateReport } from '../support/ssot-project.ts';

type Relation = { type: string; target: string };
const TYPES = ['implements', 'satisfies', 'refines', 'verifies', 'verifiedBy', 'dependsOn', 'uses', 'includes', 'traces', 'relatedTo'];

const element = (id: string, level: string, relations: Relation[] = []) => ({
  id,
  level,
  ...Object.fromEntries(TYPES.map((type) => [`${type}Targets`, relations.filter((r) => r.type === type).map((r) => r.target)])),
  relationNotes: relations,
});
const requirement = (id: string, relations: Relation[] = []) => ({
  ...element(id, 'L1', relations),
  name: id,
  description: id,
  type: 'functional',
  priority: 'must',
  rationale: 'r',
  basis: [{ kind: 'decision', ref: 'docs/decisions/0001.md', note: 'n' }],
  confirmation: 'confirmed',
  acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
});
const term = {
  ...element('TERM-001', 'L0'),
  term: 't',
  definition: 'd',
  category: 'technical',
  synonyms: [],
  relatedTerms: [],
  translations: [],
  examples: [],
  deprecated: false,
};

/** Instances of one more Contract of the project: the file is named after the Contract. */
type Binding = { contract: string; specs: object[] };

let compiled: string | undefined;

/**
 * The checks of the shipped Contracts as code, compiled once for all the projects. Without them, each run of `validate` compiles the same
 * Contracts again, which takes almost all of its time.
 */
function compiledChecks(): string {
  if (compiled === undefined) {
    const directory = writeProject([], term, [], { compile: true });
    const { status, stderr } = ssot(['compile-behaviors', '--out', 'behaviors'], directory);
    if (status !== 0) throw new Error(`the shipped Contracts do not compile: ${stderr}`);
    compiled = join(directory, 'behaviors');
  }
  return compiled;
}

/**
 * Writes a project that has nothing but a copy of the shipped Contracts under node_modules, and returns its directory.
 * With `defaults`, every binding applies the `default` of its Contract to the Instances (`compose: { defaults: true }`). With `compile`, the
 * project has no compiled checks, and `validate` compiles the Contracts itself, as in a project that writes no `behaviors` (the compiled checks
 * do not fit a project with defaults).
 */
function writeProject(requirements: object[], termSpec: object, bindings: Binding[], { defaults = false, compile = false } = {}): string {
  const compose = defaults ? { compose: { defaults: true } } : {};
  const directory = mkdtempSync(join(tmpdir(), 'speckeeper-standard-'));
  const shipped = join(directory, 'node_modules', 'speckeeper', 'ssot', 'standard');
  mkdirSync(shipped, { recursive: true });
  cpSync(join(repoRoot, 'ssot', 'standard'), shipped, { recursive: true });
  if (!compile) cpSync(compiledChecks(), join(directory, 'behaviors'), { recursive: true });
  writeFileSync(join(directory, 'fr.yaml'), requirements.map((r) => stringify(r)).join('---\n'));
  writeFileSync(join(directory, 'term.yaml'), stringify(termSpec));
  for (const { contract, specs } of bindings) writeFileSync(join(directory, `${contract}.yaml`), specs.map((s) => stringify(s)).join('---\n'));
  writeFileSync(
    join(directory, 'ssot.config.yaml'),
    stringify({
      contracts: ['node_modules/speckeeper/ssot/standard'],
      ...(compile ? {} : { behaviors: 'behaviors' }),
      instances: [
        { files: ['fr.yaml'], contract: 'speckeeper.functional-requirement@1.0.0', ...compose },
        { files: ['term.yaml'], contract: 'speckeeper.term@1.0.0', ...compose },
        ...bindings.map(({ contract }) => ({ files: [`${contract}.yaml`], contract: `speckeeper.${contract}@1.0.0`, ...compose })),
      ],
    }),
  );
  return directory;
}

function validateProject(requirements: object[], termSpec: object = term, bindings: Binding[] = []) {
  const directory = writeProject(requirements, termSpec, bindings);
  return { directory, ...validateReport(directory) };
}

/** The violations of severity error, as `<Behavior, or the kind of a violation that no Behavior reports>:<Instance>`. */
function validate(requirements: object[], bindings: Binding[] = []) {
  const { status, report } = validateProject(requirements, term, bindings);
  return { status, errors: report.violations.filter((v) => v.severity === 'error').map((v) => `${v.behavior ?? v.kind}:${v.instance}`) };
}

// @verifies TYPE-5-01, TYPE-6-01, TYPE-7-01, FR-003-01
describe('SSOT-1300: the shipped Contracts stand alone', { timeout: 180_000 }, () => {
  it('passes a project that has nothing but the shipped Contracts', () => {
    const requirements = [requirement('FR-001', [{ type: 'satisfies', target: 'FR-002' }]), requirement('FR-002')];
    const { status, report } = validateReport(writeProject(requirements, term, [], { compile: true }));
    expect(report.violations.filter((v) => v.severity === 'error')).toEqual([]);
    expect(status).toBe(0);
    // the compiled checks that the other tests use give the same report
    expect(validateReport(writeProject(requirements, term, []))).toEqual({ status, report });
  });

  it('negative control: a relation to a level that its type does not allow', () => {
    expect(validate([requirement('FR-001', [{ type: 'includes', target: 'TERM-001' }])])).toEqual({ status: 1, errors: ['relationLevel:FR-001'] });
  });

  it('negative control: a self-reference', () => {
    expect(validate([requirement('FR-001', [{ type: 'uses', target: 'FR-001' }])])).toEqual({ status: 1, errors: ['relationLevel:FR-001'] });
  });

  it('passes a relation written in <type>Targets only, without a note: a requirement that satisfies a use case', () => {
    const satisfying = { ...requirement('FR-001'), satisfiesTargets: ['UC-001'], relationNotes: undefined };
    const noteless = JSON.parse(JSON.stringify(satisfying)) as object;
    // before the change, relationNotesAgree asked for the same relation in relationNotes and failed FR-001
    expect(validate([noteless, requirement('FR-002', [{ type: 'satisfies', target: 'FR-001' }])], [{ contract: 'usecase', specs: [usecase] }])).toEqual({
      status: 0,
      errors: [],
    });
  });

  it('passes a note for some of the relations only', () => {
    const partly = { ...requirement('FR-001', [{ type: 'satisfies', target: 'FR-002' }]), usesTargets: ['FR-002'] };
    expect(validate([partly, requirement('FR-002')])).toEqual({ status: 0, errors: [] });
  });

  it('negative control: a note whose target is not in the <type>Targets of its type, and a note of an unknown type', () => {
    const unlisted = { ...requirement('FR-001'), relationNotes: [{ type: 'uses', target: 'FR-002', description: 'd' }] };
    const unknown = { ...requirement('FR-002'), relationNotes: [{ type: 'owns', target: 'FR-001' }] };
    const { status, report } = validateProject([unlisted, unknown]);
    expect(status).toBe(1);
    const reasons = report.violations.filter((v) => v.behavior === 'relationNotesAgree').map((v) => `${v.instance}: ${v.reason}`);
    expect(reasons).toEqual([
      'FR-001: the relations of the element disagree: the note of type uses to FR-002 is not in usesTargets',
      'FR-002: the relations of the element disagree: note of the unknown type owns to FR-001',
    ]);
  });
});

const usecase = {
  ...element('UC-001', 'L0'),
  name: 'Read a file',
  description: 'A user reads a file.',
  actor: 'user',
  secondaryActors: [],
  preconditions: [],
  postconditions: [],
  relatedScreens: [],
  relatedProcessFlows: [],
  mainFlow: [{ stepNumber: 1, type: 'user_action', description: 'The user opens the file.' }],
  alternativeFlows: [],
  exceptions: [],
};
/** A design item derived from the requirements it satisfies (`extra` may change where it is derived from). */
const designItem = (id: string, satisfiesTargets: string[], extra: object = {}) => ({
  id,
  title: `The parser rule ${id}`,
  statement: 'parse() rejects an input that is not closed and returns the error.',
  derivedFrom: 'requirement',
  appliesTo: { languages: ['ts', 'go'] },
  satisfiesTargets,
  ...extra,
});
/** A design item written from what is not a requirement: a record, a standard or the code. */
const designItemFrom = (id: string, derivedFrom: string, extra: object = {}) => {
  const { satisfiesTargets: _none, ...item } = designItem(id, [], { derivedFrom, ...extra });
  return item;
};
const decision = (id: string, refinesTargets: string[], extra: object = {}) => ({
  id,
  title: `The detail ${id}`,
  statement: 'An input that ends inside a string is not closed.',
  appliesTo: { languages: ['ts'] },
  refinesTargets,
  ...extra,
});
const explanation = (id: string, describesTargets: string[], extra: object = {}) => ({
  id,
  title: `The note ${id}`,
  text: 'The parser stops at the first input that is not closed.',
  describesTargets,
  ...extra,
});
const external = (id: string, extra: object = {}) => ({
  id,
  title: 'A vendored table of character classes',
  statement: 'The table of character classes, copied at version 2.1.0.',
  source: 'https://example.com/char-table',
  version: '2.1.0',
  ...extra,
});

/** A project with one item of each type of the trace, all of them well formed. */
const traceProject = (): { requirements: object[]; bindings: Binding[] } => ({
  requirements: [
    requirement('FR-001', [{ type: 'satisfies', target: 'UC-001' }]),
    { ...requirement('FR-002'), basis: [{ kind: 'decision', ref: 'docs/decisions/0001.md', note: 'The parser stops at the first error.' }] },
  ],
  bindings: [
    { contract: 'usecase', specs: [usecase] },
    {
      contract: 'design-item',
      specs: [
        designItem('PARSE-1', ['FR-001'], {
          appliesTo: { languages: ['ts', 'go', 'rust', 'shell', 'python', 'php', 'swift', 'c'], dialects: ['sqlite'] },
          values: [
            { subject: 'parse', property: 'max', value: 3 },
            { subject: 'parse', property: 'error', value: 'ParseError', language: 'go' },
            { subject: 'parse.depth', property: 'max', value: 3, inCode: true },
            { subject: 'parse', property: 'default', value: false, dialect: 'sqlite' },
          ],
          rationale: 'An input that is not closed cannot be read in part.',
          dependsOnTargets: ['PARSE-2'],
          excludesTargets: ['LEX-1'],
          basis: [
            { kind: 'standard', ref: 'https://example.com/grammar#section-2', note: 'The grammar closes every string.' },
            { kind: 'none', note: 'No record of the limit of 3 was found in the issues or the design notes.' },
          ],
          visibility: 'external',
          acceptanceCriteria: [{ id: 'PARSE-1-01', description: 'd', verificationMethod: 'analysis', kind: 'robust' }],
        }),
        designItem('PARSE-2', ['FR-001', 'FR-002']),
        designItemFrom('LEX-1', 'implementation'),
        designItemFrom('LEX-2', 'record', { basis: [{ kind: 'decision', ref: 'docs/decisions/0002.md', note: 'n' }] }),
        designItemFrom('LEX-3', 'standard', { basis: [{ kind: 'standard', ref: 'https://example.com/lexical', note: 'n' }] }),
        designItemFrom('LEX-4', 'record', { basis: [{ kind: 'record', ref: 'CHANGELOG.md', note: 'The lexer was described in the notes of a release.' }] }),
      ],
    },
    { contract: 'decision', specs: [decision('PARSE-1-1', ['PARSE-1'], {
          dependsOnTargets: ['PARSE-2'],
          basis: [{ kind: 'decision', ref: 'issue 12', note: 'A string that is not closed ends the input.' }],
        })] },
    { contract: 'explanation', specs: [explanation('DOC-1', ['FR-001', 'PARSE-1', 'PARSE-1-1', 'EXT-1', 'UC-001', 'TERM-001'])] },
    { contract: 'external', specs: [external('EXT-1')] },
  ],
});

/** The trace project with one more item of a Contract, or with the item of the same ID replaced. */
function traceWith(contract: string, item: { id: string }) {
  const { requirements, bindings } = traceProject();
  const changed = bindings.map((b) =>
    b.contract !== contract ? b : { contract, specs: [...b.specs.filter((s) => (s as { id: string }).id !== item.id), item] },
  );
  return validate(requirements, changed);
}

const sorted = (result: { status: number | null; errors: string[] }) => ({ status: result.status, errors: [...result.errors].sort() });

// @verifies TYPE-2-01, TYPE-3-01, TYPE-10-02, TYPE-4-01, TYPE-8-01, TYPE-9-01, FR-003-01
describe('SSOT-1300: the shipped types of the trace', { timeout: 600_000 }, () => {
  it('passes a project with a use case, design items derived from each source, a decision, an explanation and an external item', () => {
    const { requirements, bindings } = traceProject();
    expect(validate(requirements, bindings)).toEqual({ status: 0, errors: [] });
  });

  it.each([
    ['a design item without derivedFrom', 'design-item', { ...designItem('PARSE-9', ['FR-001']), derivedFrom: undefined }, ['relation:FR-001', 'schema:PARSE-9']],
    ['a derivedFrom that is not listed', 'design-item', designItem('PARSE-9', ['FR-001'], { derivedFrom: 'guess' }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a design item derived from a requirement without satisfiesTargets', 'design-item', designItemFrom('PARSE-9', 'requirement'), ['satisfiesWhenFromRequirement:PARSE-9']],
    ['a design item derived from a requirement whose satisfiesTargets is empty', 'design-item', designItem('PARSE-9', []), ['satisfiesWhenFromRequirement:PARSE-9']],
    ['a design item derived from a record without basis', 'design-item', designItemFrom('PARSE-9', 'record'), ['basisWhenFromRecordOrStandard:PARSE-9']],
    ['a design item derived from a standard whose basis is empty', 'design-item', designItemFrom('PARSE-9', 'standard', { basis: [] }), ['basisWhenFromRecordOrStandard:PARSE-9']],
    [
      'a design item derived from a standard whose basis holds only a record',
      'design-item',
      designItemFrom('PARSE-9', 'standard', { basis: [{ kind: 'record', ref: 'CHANGELOG.md', note: 'n' }] }),
      ['basisWhenFromRecordOrStandard:PARSE-9'],
    ],
    [
      'a design item derived from a record whose basis holds only a standard',
      'design-item',
      designItemFrom('PARSE-9', 'record', { basis: [{ kind: 'standard', ref: 'https://example.com/lexical', note: 'n' }] }),
      ['basisWhenFromRecordOrStandard:PARSE-9'],
    ],
    ['a visibility that is not listed', 'design-item', designItem('PARSE-9', ['FR-001'], { visibility: 'internal' }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a visibility of a decision that is not listed', 'decision', decision('PARSE-1-9', ['PARSE-1'], { visibility: 'internal' }), ['schema:PARSE-1-9']],
    ['an acceptance criterion of a design item with a kind that is not listed', 'design-item', designItem('PARSE-9', ['FR-001'], { acceptanceCriteria: [{ id: 'PARSE-9-01', description: 'd', kind: 'edge' }] }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a design item that excludes an ID that no Instance has', 'design-item', designItem('PARSE-9', ['FR-001'], { excludesTargets: ['PARSE-404'] }), ['relation:PARSE-9']],
    ['a design item that excludes a requirement', 'design-item', designItem('PARSE-9', ['FR-001'], { excludesTargets: ['FR-001'] }), ['relation:PARSE-9']],
    ['a decision that excludes a design item', 'decision', decision('PARSE-1-9', ['PARSE-1'], { excludesTargets: ['PARSE-2'] }), ['relation:PARSE-1-9']],
    ['a value whose inCode is no truth value', 'design-item', designItem('PARSE-9', ['FR-001'], { values: [{ subject: 'parse', property: 'max', value: 3, inCode: 'yes' }] }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a design item that satisfies a term', 'design-item', designItem('PARSE-9', ['TERM-001']), ['relation:PARSE-9']],
    ['a design item that satisfies a use case', 'design-item', designItem('PARSE-9', ['UC-001']), ['relation:PARSE-9']],
    ['a design item that satisfies an ID that no Instance has', 'design-item', designItem('PARSE-9', ['FR-999']), ['relation:PARSE-9']],
    ['a design item without appliesTo', 'design-item', { ...designItem('PARSE-9', ['FR-001']), appliesTo: undefined }, ['relation:FR-001', 'schema:PARSE-9']],
    ['a design item whose appliesTo.languages is empty', 'design-item', designItem('PARSE-9', ['FR-001'], { appliesTo: { languages: [] } }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a language that is not listed', 'design-item', designItem('PARSE-9', ['FR-001'], { appliesTo: { languages: ['java'] } }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a kind of file that is not listed beside file', 'design-item', designItem('PARSE-9', ['FR-001'], { appliesTo: { languages: ['file', 'yaml'] } }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a value of a property that is not listed', 'design-item', designItem('PARSE-9', ['FR-001'], { values: [{ subject: 'parse', property: 'limit', value: 3 }] }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a title of two lines', 'design-item', designItem('PARSE-9', ['FR-001'], { title: 'one\ntwo' }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a statement of white space only', 'design-item', designItem('PARSE-9', ['FR-001'], { statement: '   ' }), ['hasBody:PARSE-9']],
    ['a decision that refines a requirement', 'decision', decision('PARSE-1-9', ['FR-001']), ['relation:PARSE-1-9']],
    ['a decision that refines a decision', 'decision', decision('PARSE-1-9', ['PARSE-1-1']), ['relation:PARSE-1-9']],
    ['a decision that refines an explanation', 'decision', decision('PARSE-1-9', ['DOC-1']), ['relation:PARSE-1-9']],
    ['a decision that refines two design items', 'decision', decision('PARSE-1-9', ['PARSE-1', 'PARSE-2']), ['schema:PARSE-1-9']],
    ['a decision without appliesTo', 'decision', { ...decision('PARSE-1-9', ['PARSE-1']), appliesTo: undefined }, ['schema:PARSE-1-9']],
    ['a decision with the ID of a design item', 'decision', decision('PARSE-1', ['PARSE-2']), ['identity:PARSE-1']],
    ['an explanation that describes an explanation', 'explanation', explanation('DOC-9', ['DOC-1']), ['describesKnownTargets:DOC-9']],
    ['an explanation that describes an ID that no Instance has', 'explanation', explanation('DOC-9', ['FR-999']), ['describesKnownTargets:DOC-9']],
    ['an explanation that describes nothing', 'explanation', explanation('DOC-9', []), ['schema:DOC-9']],
    ['an explanation whose text is white space only', 'explanation', explanation('DOC-9', ['FR-001'], { text: ' ' }), ['hasBody:DOC-9']],
    ['an external item without its source', 'external', { ...external('EXT-9'), source: undefined }, ['schema:EXT-9']],
    ['an external item without its version', 'external', { ...external('EXT-9'), version: undefined }, ['schema:EXT-9']],
    ['a design item that depends on itself', 'design-item', designItem('PARSE-9', ['FR-001'], { dependsOnTargets: ['PARSE-9'] }), ['dependsOnNoCycle:PARSE-9']],
    [
      'two design items that depend on each other',
      'design-item',
      designItem('PARSE-2', ['FR-001'], { dependsOnTargets: ['PARSE-1'] }),
      ['dependsOnNoCycle:PARSE-1', 'dependsOnNoCycle:PARSE-2'],
    ],
    ['a dependency on an ID that no Instance has', 'decision', decision('PARSE-1-9', ['PARSE-1'], { dependsOnTargets: ['PARSE-99'] }), ['relation:PARSE-1-9']],
    ['a basis of a kind that is not listed', 'design-item', designItem('PARSE-9', ['FR-001'], { basis: [{ kind: 'guess', ref: 'r', note: 'n' }] }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a basis without its note', 'design-item', designItem('PARSE-9', ['FR-001'], { basis: [{ kind: 'none' }] }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a basis of a decision without its ref', 'design-item', designItem('PARSE-9', ['FR-001'], { basis: [{ kind: 'decision', note: 'n' }] }), ['relation:FR-001', 'schema:PARSE-9']],
    ['a basis of a standard without its ref', 'decision', decision('PARSE-1-9', ['PARSE-1'], { basis: [{ kind: 'standard', note: 'n' }] }), ['schema:PARSE-1-9']],
    ['a basis of a record without its ref', 'decision', decision('PARSE-1-9', ['PARSE-1'], { basis: [{ kind: 'record', note: 'n' }] }), ['schema:PARSE-1-9']],
  ] as const)('negative control: %s', (_name, contract, item, errors) => {
    expect(sorted(traceWith(contract, JSON.parse(JSON.stringify(item)) as { id: string }))).toEqual({ status: 1, errors: [...errors].sort() });
  });

  it.each([[['file']], [['doc']], [['ts', 'file']]])('passes a design item realized by %j', (languages) => {
    expect(traceWith('design-item', designItem('PARSE-9', ['FR-001'], { appliesTo: { languages } }))).toEqual({ status: 0, errors: [] });
  });

  it('passes a decision that is visible to the users (visibility external)', () => {
    expect(traceWith('decision', decision('PARSE-1-9', ['PARSE-1'], { visibility: 'external' }))).toEqual({ status: 0, errors: [] });
  });

  it('negative control: an Instance bound to the abstract parent', () => {
    const { requirements, bindings } = traceProject();
    const result = ssot(['validate'], writeProject(requirements, term, [...bindings, { contract: 'trace-item', specs: [designItem('PARSE-9', ['FR-001'])] }]));
    expect(result.status).toBe(2);
    expect((JSON.parse(result.stderr) as { errors: { code: string; path: string }[] }).errors).toEqual([
      expect.objectContaining({ code: 'abstract-contract-bound', path: 'ssot.config.yaml#/instances/7/contract' }),
    ]);
  });
});

// @verifies TYPE-12-01, TYPE-1, COVER-12-02, COVER-15-03, TRACE-28-02
describe('SSOT-1300: the optional fields of a requirement', { timeout: 180_000 }, () => {
  const derived = (kind: string) => ({
    ...requirement('FR-003'),
    derived: true,
    derivedRationale: 'The limit follows from the size of the buffer, not from a use case.',
    acceptanceCriteria: [
      { id: 'FR-003-01', description: 'd', verificationMethod: 'test', kind: 'normal' },
      { id: 'FR-003-02', description: 'd', verificationMethod: 'test', kind },
    ],
  });

  it('passes a requirement with the kind of its acceptance criteria and derived, derivedRationale', () => {
    expect(validate([requirement('FR-001'), derived('robust')])).toEqual({ status: 0, errors: [] });
  });

  it('passes a requirement that excludes another one, and refuses one that is not there', () => {
    expect(validate([requirement('FR-001'), { ...requirement('FR-004'), excludesTargets: ['FR-001'] }])).toEqual({ status: 0, errors: [] });
    expect(validate([requirement('FR-001'), { ...requirement('FR-004'), excludesTargets: ['FR-404'] }])).toEqual({ status: 1, errors: ['relation:FR-004'] });
  });

  describe('the findings of a reader of two requirements', () => {
    const found = (...relationFindings: object[]) => validate([requirement('FR-001'), { ...requirement('FR-004'), relationFindings }]);
    const none = { target: 'FR-001', finding: 'none', note: 'Both use the same reader of dates.' };
    const contradiction = { target: 'FR-001', finding: 'contradiction', note: 'The limits differ.' };

    it('passes a contradiction with and without its resolution, and the finding of no relation', () => {
      expect(found(none, contradiction, { ...contradiction, resolution: 'The limit of FR-001 was taken.' })).toEqual({ status: 0, errors: [] });
    });

    it.each<[string, object, string]>([
      ['a target that no requirement is', { ...none, target: 'FR-404' }, 'relation:FR-004'],
      ['a finding that is not listed', { ...none, finding: 'similar' }, 'schema:FR-004'],
      ['no note', { target: 'FR-001', finding: 'none' }, 'schema:FR-004'],
      ['a blank note', { ...none, note: ' ' }, 'schema:FR-004'],
      ['a blank resolution', { ...contradiction, resolution: ' ' }, 'schema:FR-004'],
      ['a resolution of no relation', { ...none, resolution: 'x' }, 'schema:FR-004'],
    ])('negative control: a finding with %s', (_, finding, error) => {
      expect(found(finding)).toEqual({ status: 1, errors: [error] });
    });
  });

  it('passes a requirement that accepts input, and refuses another value of the field', () => {
    expect(validate([requirement('FR-001'), { ...derived('robust'), acceptsInput: true }])).toEqual({ status: 0, errors: [] });
    expect(validate([requirement('FR-001'), { ...derived('robust'), acceptsInput: 'yes' }])).toEqual({ status: 1, errors: ['schema:FR-003'] });
    expect(validate([requirement('FR-001'), { ...derived('robust'), rigor: 'strict' }])).toEqual({ status: 0, errors: [] });
    expect(validate([requirement('FR-001'), { ...derived('robust'), rigor: '' }])).toEqual({ status: 1, errors: ['schema:FR-003'] });
  });

  it('negative control: a kind outside normal and robust', () => {
    expect(validate([requirement('FR-001'), derived('edge')])).toEqual({ status: 1, errors: ['schema:FR-003'] });
  });

  it('passes an acceptance criterion verified by analysis (a measurement)', () => {
    const measured = { ...requirement('FR-004'), acceptanceCriteria: [{ id: 'FR-004-01', description: 'd', verificationMethod: 'analysis' }] };
    expect(validate([requirement('FR-001'), measured])).toEqual({ status: 0, errors: [] });
  });

  it('negative control: a verification method outside the list', () => {
    const guessed = { ...requirement('FR-004'), acceptanceCriteria: [{ id: 'FR-004-01', description: 'd', verificationMethod: 'estimate' }] };
    expect(validate([requirement('FR-001'), guessed])).toEqual({ status: 1, errors: ['schema:FR-004'] });
  });

  it('passes an acceptance criterion of several methods, all of them or one, each with the evidence of its own', () => {
    for (const verificationMethods of [{ all: [{ method: 'test' }, { method: 'inspection', evidence: ['docs/review.md'] }] }, { any: [{ method: 'analysis' }, { method: 'demo' }] }]) {
      const several = { ...requirement('FR-004'), acceptanceCriteria: [{ id: 'FR-004-01', description: 'd', verificationMethods }] };
      expect(validate([requirement('FR-001'), several])).toEqual({ status: 0, errors: [] });
    }
  });

  it.each([
    ['no list', { verificationMethods: {} }],
    ['an empty list', { verificationMethods: { all: [] } }],
    ['both lists', { verificationMethods: { all: [{ method: 'test' }], any: [{ method: 'demo' }] } }],
    ['a method outside the list of methods', { verificationMethods: { all: [{ method: 'estimate' }] } }],
    ['a method by its name alone', { verificationMethods: { any: ['test'] } }],
    ['a field that is not known', { verificationMethods: { all: [{ method: 'test', kind: 'robust' }] } }],
    ['verificationMethod beside it', { verificationMethod: 'test', verificationMethods: { all: [{ method: 'demo' }] } }],
    ['evidence beside it', { evidence: ['docs/review.md'], verificationMethods: { all: [{ method: 'demo' }] } }],
  ])('negative control: several methods with %s', (_, fields) => {
    const several = { ...requirement('FR-004'), acceptanceCriteria: [{ id: 'FR-004-01', description: 'd', ...fields }] };
    expect(validate([requirement('FR-001'), several])).toEqual({ status: 1, errors: ['schema:FR-004'] });
  });

  it('passes the evidence of an acceptance criterion: paths and IDs', () => {
    const recorded = { ...requirement('FR-004'), acceptanceCriteria: [{ id: 'FR-004-01', description: 'd', verificationMethod: 'review', evidence: ['docs/review.md', 'FR-001'] }] };
    expect(validate([requirement('FR-001'), recorded])).toEqual({ status: 0, errors: [] });
  });

  it.each([['no list', 'docs/review.md'], ['an entry that is no text', [1]], ['an empty entry', ['']]])('negative control: evidence with %s', (_, evidence) => {
    const recorded = { ...requirement('FR-004'), acceptanceCriteria: [{ id: 'FR-004-01', description: 'd', verificationMethod: 'review', evidence }] };
    const { status, errors } = validate([requirement('FR-001'), recorded]);
    expect(status).toBe(1);
    expect(new Set(errors)).toEqual(new Set(['schema:FR-004']));
  });

  it('negative control: a basis of a requirement whose kind needs a ref and has none', () => {
    const unfounded = { ...requirement('FR-005'), basis: [{ kind: 'decision', note: 'n' }] };
    expect(validate([requirement('FR-001'), unfounded])).toEqual({ status: 1, errors: ['schema:FR-005'] });
  });
});

// @verifies TYPE-1-01, FR-029-01, FR-029-03
describe('SSOT-1300: the basis and the confirmation of a requirement', { timeout: 180_000 }, () => {
  it('passes a requirement before its confirmation whose basis holds a decision among other kinds', () => {
    const unconfirmed = {
      ...requirement('FR-006'),
      confirmation: 'unconfirmed',
      basis: [
        { kind: 'standard', ref: 'https://example.com/grammar', note: 'n' },
        { kind: 'decision', ref: 'issue 7', note: 'n' },
      ],
    };
    expect(validate([requirement('FR-001'), unconfirmed])).toEqual({ status: 0, errors: [] });
  });

  it.each([
    ['a requirement whose basis holds no decision', { basis: [{ kind: 'standard', ref: 'https://example.com/grammar', note: 'n' }] }, 'basisHasDecision:FR-006'],
    ['a requirement whose basis is empty', { basis: [] }, 'basisHasDecision:FR-006'],
    ['a requirement whose basis holds only a record', { basis: [{ kind: 'record', ref: 'CHANGELOG.md', note: 'n' }] }, 'basisHasDecision:FR-006'],
    ['a requirement without basis', { basis: undefined }, 'schema:FR-006'],
    ['a requirement without confirmation', { confirmation: undefined }, 'schema:FR-006'],
    ['a confirmation that is not listed', { confirmation: 'maybe' }, 'schema:FR-006'],
  ] as const)('negative control: %s', (_name, change, error) => {
    const changed = JSON.parse(JSON.stringify({ ...requirement('FR-006'), ...change })) as object;
    expect(validate([requirement('FR-001'), changed])).toEqual({ status: 1, errors: [error] });
  });

  it('fails for a design item in the file of the requirements', () => {
    const misplaced = designItem('PARSE-1', ['FR-001']);
    const { status, errors } = validate([requirement('FR-001'), misplaced]);
    expect(status).toBe(1);
    expect(errors).toContain('schema:PARSE-1');
    // the same item in the file of the design items passes
    expect(validate([requirement('FR-001')], [{ contract: 'design-item', specs: [misplaced] }])).toEqual({ status: 0, errors: [] });
  });
});

// @verifies TYPE-8-01
describe('SSOT-1300: an explanation describes every kind of item that it may name', { timeout: 300_000 }, () => {
  it.each([
    ['a requirement', 'FR-001'],
    ['a design item', 'PARSE-1'],
    ['a decision', 'PARSE-1-1'],
    ['an external item', 'EXT-1'],
    ['a use case', 'UC-001'],
    ['a term', 'TERM-001'],
  ])('passes an explanation that describes only %s', (_name, id) => {
    const { requirements, bindings } = traceProject();
    const changed = bindings.map((b) => (b.contract === 'explanation' ? { contract: b.contract, specs: [explanation('DOC-1', [id])] } : b));
    expect(validate(requirements, changed)).toEqual({ status: 0, errors: [] });
  });

  it('negative control: an explanation that describes a design item that violates its own Contract names it', () => {
    const { requirements, bindings } = traceProject();
    const changed = bindings.map((b) =>
      b.contract === 'design-item'
        ? { contract: b.contract, specs: [...b.specs, designItem('PARSE-9', ['FR-001'], { derivedFrom: 'guess' })] }
        : b.contract === 'explanation'
          ? { contract: b.contract, specs: [...b.specs, explanation('DOC-9', ['PARSE-9'])] }
          : b,
    );
    const { status, report } = validateProject(requirements, term, changed);
    expect(status).toBe(1);
    // FR-001 is reported too: a design item that satisfies it violates its own Contract (the relation from the design item to the requirement).
    expect(report.violations.filter((v) => v.severity === 'error').map((v) => `${v.behavior ?? v.kind}:${v.instance}`).sort()).toEqual([
      'describesKnownTargets:DOC-9',
      'relation:FR-001',
      'schema:PARSE-9',
    ]);
    expect(report.violations.find((v) => v.behavior === 'describesKnownTargets')?.reason).toContain('violating its own Contract): PARSE-9');
  });
});

// @verifies TYPE-12-01
describe('SSOT-1300: a use case and a term need only their meaningful fields', { timeout: 300_000 }, () => {
  /** A use case with only the fields that it needs: no empty list, and no list of the requirements that satisfy it. */
  const minimalUseCase = {
    id: 'UC-001',
    level: 'L0',
    name: 'Read a file',
    description: 'A user reads a file.',
    actor: 'user',
    mainFlow: [{ stepNumber: 1, type: 'user_action', description: 'The user opens the file.' }],
  };
  const minimalTerm = { id: 'TERM-001', level: 'L0', term: 't', definition: 'd', category: 'technical' };
  const satisfying = requirement('FR-001', [{ type: 'satisfies', target: 'UC-001' }]);
  const run = (useCase: object, termSpec: object = minimalTerm, requirements: object[] = [satisfying]) => {
    const { status, report } = validateProject(requirements, termSpec, [{ contract: 'usecase', specs: [JSON.parse(JSON.stringify(useCase)) as object] }]);
    const listed = (severity: string) => report.violations.filter((v) => v.severity === severity).map((v) => `${v.behavior ?? v.kind}:${v.instance}`);
    return { status, errors: listed('error'), warnings: listed('warning') };
  };

  it('passes a use case and a term without their optional fields, the requirement naming the use case on its side only', () => {
    expect(run(minimalUseCase)).toEqual({ status: 0, errors: [], warnings: [] });
  });

  it('negative control: a use case that no functional requirement satisfies is reported from the other side', () => {
    expect(run(minimalUseCase, minimalTerm, [requirement('FR-001')])).toEqual({ status: 0, errors: [], warnings: ['satisfiedByFunctionalRequirement:UC-001'] });
  });

  it.each([
    ['a use case without its name', { name: undefined }, ['schema:UC-001', 'relation:FR-001']],
    ['a use case without its description', { description: undefined }, ['schema:UC-001', 'relation:FR-001']],
    ['a use case without its actor', { actor: undefined }, ['schema:UC-001', 'relation:FR-001']],
    ['a use case without its main flow', { mainFlow: undefined }, ['schema:UC-001', 'relation:FR-001']],
    ['a use case whose main flow is empty', { mainFlow: [] }, ['mainFlowMin1:UC-001']],
  ] as const)('negative control: %s', (_name, change, errors) => {
    expect(run({ ...minimalUseCase, ...change }).errors.sort()).toEqual([...errors].sort());
  });

  it.each([
    ['a term without its definition', { definition: undefined }],
    ['a term without its category', { category: undefined }],
  ] as const)('negative control: %s', (_name, change) => {
    expect(run(minimalUseCase, JSON.parse(JSON.stringify({ ...minimalTerm, ...change })) as object).errors).toEqual(['schema:TERM-001']);
  });

  it('passes a requirement, a use case and a term without level when the bindings apply the defaults', () => {
    const { level: _r, ...requirementSpec } = satisfying;
    const { level: _u, ...useCase } = minimalUseCase;
    const { level: _t, ...termSpec } = minimalTerm;
    const directory = writeProject([requirementSpec], termSpec, [{ contract: 'usecase', specs: [useCase] }], { defaults: true, compile: true });
    expect(validateReport(directory)).toMatchObject({ status: 0, report: { summary: { errors: 0 } } });
  });

  it('negative control: without the defaults, level is still required', () => {
    const { level: _u, ...useCase } = minimalUseCase;
    expect(run(useCase).errors.sort()).toEqual(['relation:FR-001', 'schema:UC-001']);
  });
});

// @verifies LINT-401-06
describe('SSOT-1300: a requirement that an item of the trace names is no orphan', { timeout: 180_000 }, () => {
  const orphans = (requirements: object[], bindings: Binding[]) =>
    validateProject(requirements, term, bindings)
      .report.violations.filter((v) => v.behavior === 'noOrphan')
      .map((v) => v.instance)
      .sort();

  it('does not report a requirement that only a design item satisfies or only an explanation describes, and reports the one that nothing names', () => {
    expect(
      orphans(
        [requirement('FR-001'), requirement('FR-002'), requirement('FR-003')],
        [
          { contract: 'design-item', specs: [designItem('PARSE-1', ['FR-001'])] },
          { contract: 'explanation', specs: [explanation('DOC-1', ['FR-002'])] },
        ],
      ),
    ).toEqual(['FR-003', 'TERM-001']);
  });

  it('negative control: a requirement that a design item does not satisfy is reported', () => {
    expect(orphans([requirement('FR-001')], [{ contract: 'design-item', specs: [designItemFrom('PARSE-1', 'implementation')] }])).toEqual([
      'FR-001',
      'TERM-001',
    ]);
  });
});

// @verifies TYPE-11-01
describe('SSOT-1300: a field that the Contract of an item does not declare', { timeout: 300_000 }, () => {
  it.each([
    ['a requirement', 'fr', { ...requirement('FR-009'), priorty: 'must' }, 'FR-009'],
    ['a term', 'term', { ...term, defintion: 'd' }, 'TERM-001'],
    ['a use case', 'usecase', { ...usecase, relatedRequirements: [] }, 'UC-001'],
    ['a design item', 'design-item', designItem('PARSE-9', ['FR-001'], { visiblity: 'external' }), 'PARSE-9'],
    ['a decision', 'decision', decision('PARSE-1-9', ['PARSE-1'], { rational: 'r' }), 'PARSE-1-9'],
    ['an explanation', 'explanation', explanation('DOC-9', ['FR-001'], { txt: 't' }), 'DOC-9'],
    ['an external item', 'external', external('EXT-9', { versions: '2' }), 'EXT-9'],
  ] as const)('fails for %s with a misspelled field (before the change it passed)', (_name, contract, item, id) => {
    const { requirements, bindings } = traceProject();
    const result =
      contract === 'fr'
        ? validateProject([...requirements, item], term, bindings)
        : contract === 'term'
          ? validateProject(requirements, item, bindings)
          : validateProject(requirements, term, bindings.map((b) => (b.contract === contract ? { contract, specs: [...b.specs.filter((s) => (s as { id: string }).id !== id), item] } : b)));
    expect(result.status).toBe(1);
    expect(result.report.violations.filter((v) => v.kind === 'schema').map((v) => `${v.instance}:${(v as { path?: string }).path}`)).toEqual([
      `${id}:/${Object.keys(item).find((key) => ['priorty', 'defintion', 'relatedRequirements', 'visiblity', 'rational', 'txt', 'versions'].includes(key))}`,
    ]);
  });

  it('negative control: passes a field that a Contract of the project adds to a shipped Contract', () => {
    const directory = writeProject([{ ...requirement('FR-001'), owner: 'team-a' }], term, []);
    mkdirSync(join(directory, 'contracts'));
    writeFileSync(
      join(directory, 'contracts', 'owned.contract.yaml'),
      stringify({
        id: 'example.owned-requirement',
        version: '1.0.0',
        typeName: 'OwnedRequirement',
        extends: 'speckeeper.functional-requirement@1.0.0',
        schema: { properties: { owner: { type: 'string' } } },
      }),
    );
    writeFileSync(
      join(directory, 'ssot.config.yaml'),
      stringify({
        contracts: ['node_modules/speckeeper/ssot/standard', 'contracts'],
        instances: [
          { files: ['fr.yaml'], contract: 'example.owned-requirement@1.0.0' },
          { files: ['term.yaml'], contract: 'speckeeper.term@1.0.0' },
        ],
      }),
    );
    const { status, report } = validateReport(directory);
    expect(report.violations.filter((v) => v.severity === 'error')).toEqual([]);
    expect(status).toBe(0);
    // the same field without the Contract of the project fails
    expect(validate([{ ...requirement('FR-001'), owner: 'team-a' }])).toEqual({ status: 1, errors: ['schema:FR-001'] });
  });
});

/** The spec without the fields of the relations that hold nothing. */
const omitted = (spec: object) =>
  Object.fromEntries(Object.entries(spec).filter(([key, value]) => !(/Targets$|^relationNotes$/.test(key) && (value as unknown[]).length === 0)));

/** What `validate` reports, and what `check` and `impact` read from the same project. */
async function results(requirements: object[], termSpec: object) {
  const { directory, status, report } = validateProject(requirements, termSpec);
  const specs = await loadSsotSpecs(directory, {});
  return { status, report, ids: specs.ids, requirements: specs.requirements, graph: specs.entries.map((e) => [e.model.id, e.data]) };
}

// @verifies TYPE-6-02
describe('SSOT-1300: a relation field with no value may be left out', { timeout: 180_000 }, () => {
  it('gives the same validate, check and impact input as the empty arrays', async () => {
    const specs = [requirement('FR-001', [{ type: 'satisfies', target: 'FR-002' }]), requirement('FR-002')];
    expect(Object.keys(omitted(specs[1]))).not.toContain('usesTargets');
    const full = await results(specs, term);
    expect(full.status).toBe(0);
    expect(await results(specs.map(omitted), omitted(term))).toEqual(full);
  });

  it('negative control: the relation that is written is still checked when the others are left out', async () => {
    const specs = [requirement('FR-001', [{ type: 'uses', target: 'FR-999' }])];
    const full = await results(specs, term);
    expect(full.status).toBe(1);
    expect(await results(specs.map(omitted), omitted(term))).toEqual(full);
  });
});
