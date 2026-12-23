/**
 * The Contracts that the package ships for other projects (ssot/standard).
 *
 * Test design (RULE-WORKER-16):
 *  - Question: can a project that has only these Contracts (no other Contract, no Leaf) validate its requirements and terms, and do the checks of the
 *    relations still fail it? Source: the package ships ssot/standard and nothing else of ssot/. Method: a project with a copy of ssot/standard under
 *    node_modules passes (exit code 0), and each violation put into it is reported by the Behavior that guards it.
 */
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { stringify } from 'yaml';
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

function validate(requirements: object[]) {
  const directory = mkdtempSync(join(tmpdir(), 'speckeeper-standard-'));
  const shipped = join(directory, 'node_modules', 'speckeeper', 'ssot', 'standard');
  mkdirSync(shipped, { recursive: true });
  cpSync(join(repoRoot, 'ssot', 'standard'), shipped, { recursive: true });
  writeFileSync(join(directory, 'fr.yaml'), requirements.map((r) => stringify(r)).join('---\n'));
  writeFileSync(join(directory, 'term.yaml'), stringify(term));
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
  const { status, report } = validateReport(directory);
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
