/**
 * The Contracts that the package ships for other projects (ssot/standard).
 *
 * Test design:
 *  - Question: can a project that has only these Contracts (no other Contract, no Leaf) validate its requirements and terms, and do the checks of the
 *    relations still fail it? Source: the package ships ssot/standard and nothing else of ssot/. Method: a project with a copy of ssot/standard under
 *    node_modules passes (exit code 0), and each violation put into it is reported by the Behavior that guards it.
 */
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { stringify } from 'yaml';
import { loadSsotSpecs } from '../../src/core/ssot-specs.ts';
import { repoRoot, validateReport } from '../support/ssot-project.ts';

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

function validateProject(requirements: object[], termSpec: object = term) {
  const directory = mkdtempSync(join(tmpdir(), 'speckeeper-standard-'));
  const shipped = join(directory, 'node_modules', 'speckeeper', 'ssot', 'standard');
  mkdirSync(shipped, { recursive: true });
  cpSync(join(repoRoot, 'ssot', 'standard'), shipped, { recursive: true });
  writeFileSync(join(directory, 'fr.yaml'), requirements.map((r) => stringify(r)).join('---\n'));
  writeFileSync(join(directory, 'term.yaml'), stringify(termSpec));
  writeFileSync(
    join(directory, 'ssot.config.yaml'),
    stringify({
      contracts: ['node_modules/speckeeper/ssot/standard'],
      instances: [
        { files: ['fr.yaml'], contract: 'speckeeper.functional-requirement@1.0.0' },
        { files: ['term.yaml'], contract: 'speckeeper.term@1.0.0' },
      ],
    }),
  );
  return { directory, ...validateReport(directory) };
}

function validate(requirements: object[]) {
  const { status, report } = validateProject(requirements);
  return { status, errors: report.violations.filter((v) => v.severity === 'error').map((v) => `${v.behavior}:${v.instance}`) };
}

describe('FR-1300: the shipped Contracts stand alone', { timeout: 180_000 }, () => {
  it('passes a project that has nothing but the shipped Contracts', () => {
    expect(validate([requirement('FR-001', [{ type: 'satisfies', target: 'FR-002' }]), requirement('FR-002')])).toEqual({ status: 0, errors: [] });
  });

  it('negative control: a relation to a level that its type does not allow', () => {
    expect(validate([requirement('FR-001', [{ type: 'includes', target: 'TERM-001' }])])).toEqual({ status: 1, errors: ['relationLevel:FR-001'] });
  });

  it('negative control: a self-reference', () => {
    expect(validate([requirement('FR-001', [{ type: 'uses', target: 'FR-001' }])])).toEqual({ status: 1, errors: ['relationLevel:FR-001'] });
  });

  it('negative control: a target without a note, and a note of an unknown type', () => {
    const noteless = { ...requirement('FR-001'), usesTargets: ['FR-002'] };
    const unknown = { ...requirement('FR-002'), relationNotes: [{ type: 'owns', target: 'FR-001' }] };
    expect(validate([noteless, unknown])).toEqual({ status: 1, errors: ['relationNotesAgree:FR-001', 'relationNotesAgree:FR-002'] });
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

describe('FR-1300: a relation field with no value may be left out', { timeout: 180_000 }, () => {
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
