/**
 * The roles (`speckeeper.role`) and what `check` compares them with (src/review/roles.ts, ssot/standard/role.contract.yaml).
 *
 * Test design:
 *  - Question 1: can the roles of a team, those that one must not hold together, and a role that people alone hold be written as Instances of the shipped
 *    Contract, and is a role that breaks its form refused? Source: ROLE-2. Method: the example of the README (ten roles) and one fault at a time, through
 *    ssot-contracts. Criterion: exit code 0; exactly the violation of the fault.
 *  - Question 2: does one key that signed the evidence of one requirement as two roles to be held apart fail, and one without the signature of a role? Source: ROLE-3. Method:
 *    checked signatures given to the function itself, as no command checks one yet. Criterion: the code, the requirement, the key and the roles. Negative controls: two keys; one key as two roles
 *    that may be one; one key on the evidence of two requirements.
 *  - Question 3: does a signature that is only written in an evidence file count for nothing? Source: ROLE-4. Method: `check` of a project whose evidence holds a signature of each role, of two keys.
 *    Criterion: it fails for the audit and for who made it, exit code 1. The type of a checked signature refuses a written one.
 *  - Question 4: does the check say what it cannot tell, and nothing at all without roles? Source: ROLE-3. Method: the summary, for the example and for a project without a role.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseAllDocuments, stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';
import { checkSsotInventory } from '../../src/core/ssot-inventory.js';
import { loadSsotSpecs, type SsotSpecs } from '../../src/core/ssot-specs.js';
import { currentSignatures } from '../../src/review/conformance-check.js';
import { evidenceState, writeEvidence, type SignatureRole } from '../../src/review/evidence.js';
import { checkRoles, type SignedRequirement } from '../../src/review/roles.js';
import type { CheckedSignature } from '../../src/review/signatures.js';
import { readStates } from '../../src/review/state.js';
import { loadConfig } from '../../src/utils/config-loader.js';
import { Ledger, S1, withBlock, withPremise } from '../support/evidence.js';
import { repoRoot, validateReport, writeSsotProject } from '../support/ssot-project.js';

type Role = { id: string; heldBy?: string; signsAs?: string; separatedFrom?: { target: string; note?: string }[] } & Record<string, unknown>;
const EXAMPLE = join(repoRoot, 'test/docs/readme/ssot-roles');
const exampleRoles = (): Role[] => parseAllDocuments(readFileSync(join(EXAMPLE, 'ssot/roles.yaml'), 'utf-8')).map((document) => document.toJS() as Role);

let directory: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'speckeeper-roles-'));
});
afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = undefined;
  rmSync(directory, { recursive: true, force: true });
});

// @verifies ROLE-2-01, ROLE-2-02
describe('the Contract of the roles', { timeout: 180_000 }, () => {
  /** The violations of the example after a change of its roles */
  const violations = (change: (role: (id: string) => Role) => void): { status: number | null; errors: string[] } => {
    const roles = exampleRoles();
    change((id) => roles.find((role) => role.id === id)!);
    cpSync(EXAMPLE, directory, { recursive: true });
    cpSync(join(repoRoot, 'ssot/standard'), join(directory, 'node_modules/speckeeper/ssot/standard'), { recursive: true });
    writeFileSync(join(directory, 'ssot/roles.yaml'), roles.map((role) => stringify(role)).join('---\n'));
    const { status, report } = validateReport(directory);
    return { status, errors: report.violations.map((violation) => `${violation.kind}:${violation.instance}`) };
  };

  it('takes the roles of the example, with those that one must not hold together and the one of people only', () => {
    expect(violations(() => {})).toEqual({ status: 0, errors: [] });
    const roles = exampleRoles();
    expect(roles.map(({ name }) => name)).toEqual(['Planning', 'Requirements', 'Design', 'Implementation', 'Test', 'Audit', 'Update of the records', 'Configuration management', 'Quality assurance', 'Release approval']);
    expect(roles.filter(({ heldBy }) => heldBy === 'human').map(({ id }) => id)).toEqual(['ROLE-RELEASE']);
    // the roles without a decision have none to be held apart from
    expect(roles.filter(({ separatedFrom }) => separatedFrom === undefined).map(({ name }) => name)).toEqual(['Planning', 'Design', 'Configuration management', 'Quality assurance', 'Release approval']);
  });

  it.each<[string, (role: (id: string) => Role) => void, string]>([
    ['a role to be held apart from that is not there', (role) => { role('ROLE-TEST').separatedFrom![0]!.target = 'ROLE-404'; }, 'relation:ROLE-TEST'],
    ['no word of who holds it', (role) => { delete role('ROLE-PLAN').heldBy; }, 'schema:ROLE-PLAN'],
    ['another holder than an agent or a human', (role) => { role('ROLE-PLAN').heldBy = 'team'; }, 'schema:ROLE-PLAN'],
    ['a signature that the evidence does not have', (role) => { role('ROLE-PLAN').signsAs = 'release'; }, 'schema:ROLE-PLAN'],
    ['a field that is not declared', (role) => { role('ROLE-PLAN').model = 'x'; }, 'schema:ROLE-PLAN'],
  ])('negative control: refuses %s', (_, change, error) => {
    expect(violations(change)).toEqual({ status: 1, errors: [error] });
  });
});

const KEYS = { one: `SHA256:${'A'.repeat(43)}`, other: `SHA256:${'B'.repeat(43)}` };
/** A signature as the check of the signatures gives it: only a test makes one by hand */
const checked = (role: SignatureRole, key: keyof typeof KEYS, target = 'FR-1', roleId?: string) => ({ role, key: KEYS[key], target, roleId }) as unknown as CheckedSignature;
/** A requirement with its checked signatures and an audit that counts */
const signed = (signatures: CheckedSignature[], rest: Partial<SignedRequirement> = {}): SignedRequirement => ({ id: 'FR-1', level: 'signed', signatures, audited: true, ...rest });
const ssotOf = (roles: Role[]) => ({ items: new Map(roles.map((role) => [role.id, { contract: 'speckeeper.role', fields: role }])) }) as unknown as SsotSpecs;
const WRITER: Role = { id: 'WRITER', signsAs: 'author' };
const READER: Role = { id: 'READER', signsAs: 'audit', separatedFrom: [{ target: 'WRITER' }] };

// @verifies ROLE-3-01, ROLE-3-02, ROLE-3-03
describe('the roles and the checked signatures of the evidence', () => {
  const found = (...[specs, requirements]: Parameters<typeof checkRoles>) => checkRoles(specs, requirements)!.issues.map(({ code, specId, message }) => `${specId ?? ''} ${code} ${message}`);

  it.each<[string, Role[]]>([
    ['the one side', [WRITER, READER]],
    ['the other side', [{ ...WRITER, separatedFrom: [{ target: 'READER' }] }, { id: 'READER', signsAs: 'audit' }]],
    ['both sides', [{ ...WRITER, separatedFrom: [{ target: 'READER' }] }, READER]],
  ])('fails for one key that signed as two roles to be held apart, written on %s', (_, roles) => {
    expect(found(ssotOf(roles), [signed([checked('author', 'one'), checked('audit', 'one')])])).toEqual([
      `FR-1 PROOF-012 One key (${KEYS.one}) signed the evidence of what the requirement is now as author and as audit, and one must not hold both roles: READER and WRITER`,
    ]);
  });

  it('fails for the key that holds both, whoever else signed', () => {
    expect(found(ssotOf([WRITER, READER]), [signed([checked('author', 'other'), checked('author', 'one'), checked('audit', 'one')])])).toHaveLength(1);
  });

  it('passes two keys, one key as two roles that may be one, and one key on the evidence of two requirements', () => {
    expect(found(ssotOf([WRITER, READER]), [signed([checked('author', 'one'), checked('audit', 'other')])])).toEqual([]);
    expect(found(ssotOf([WRITER, { id: 'READER', signsAs: 'audit' }]), [signed([checked('author', 'one'), checked('audit', 'one')])])).toEqual([]);
    const second = signed([checked('author', 'other', 'FR-2'), checked('audit', 'one', 'FR-2')], { id: 'FR-2' });
    expect(found(ssotOf([WRITER, READER]), [signed([checked('author', 'one'), checked('audit', 'other')]), second])).toEqual([]);
  });

  it('tells two roles of one kind of signature by the roles that the signatures name, and a role of another kind by its name when there is one', () => {
    const tester: Role = { id: 'TESTER', signsAs: 'author', separatedFrom: [{ target: 'WRITER' }] };
    const roles = ssotOf([WRITER, tester, READER]);
    const audit = checked('audit', 'other');
    const as = (roleId: string, key: keyof typeof KEYS) => checked('author', key, 'FR-1', roleId);
    expect(found(roles, [signed([as('WRITER', 'one'), as('TESTER', 'one'), audit])])).toEqual([
      `FR-1 PROOF-012 One key (${KEYS.one}) signed the evidence of what the requirement is now as author of two roles, and one must not hold both roles: TESTER and WRITER`,
    ]);
    // the signature of TESTER by the key of the audit is of no role that READER is held apart from
    expect(found(roles, [signed([as('WRITER', 'one'), as('TESTER', 'other'), audit])])).toEqual([]);
    expect(found(roles, [signed([as('WRITER', 'other'), as('TESTER', 'one'), audit])])).toEqual([expect.stringContaining('as author and as audit, and one must not hold both roles: READER and WRITER')]);
    // without the names, one key as both tells nothing, and the summary says so
    const summary = (...signatures: CheckedSignature[]) => /told by.*/.exec(checkRoles(roles, [signed([...signatures, audit])])!.summary)![0];
    expect(found(roles, [signed([checked('author', 'one'), checked('author', 'one'), audit])])).toEqual([]);
    expect(summary(checked('author', 'one'))).toBe('told by the keys 1, told by no signature 1 (TESTER and WRITER)');
    expect(summary(as('WRITER', 'one'), checked('author', 'one'))).toBe('told by the keys 1, told by no signature 1 (TESTER and WRITER)');
    expect(summary(as('WRITER', 'one'), as('TESTER', 'other'))).toBe('told by the keys 2, told by no signature 0');
  });

  it('fails for a requirement without the signature of a role, and names the roles', () => {
    const roles = ssotOf([WRITER, READER, { id: 'UPDATER', signsAs: 'audit' }, { id: 'PLANNER' }]);
    const without = 'FR-1 PROOF-013 The evidence of what the requirement is now has no checked signature as';
    expect(found(roles, [signed([checked('author', 'one')])])).toEqual([`${without} audit (READER, UPDATER)`]);
    expect(found(roles, [signed([])])).toEqual([`${without} author (WRITER), audit (READER, UPDATER)`]);
    // the author signs too, also where no role says so
    expect(found(ssotOf([{ id: 'READER', signsAs: 'audit' }]), [signed([checked('audit', 'one')])])).toEqual([`${without} author`]);
  });

  it('asks no signature of a requirement without an audit that counts, which fails for that, and none at the level recorded', () => {
    expect(found(ssotOf([WRITER, READER]), [signed([], { audited: false })])).toEqual([]);
    expect(found(ssotOf([WRITER, READER]), [signed([], { level: 'recorded' })])).toEqual([]);
    expect(checkRoles(ssotOf([WRITER, READER]), [signed([], { level: 'recorded' })])!.summary).toContain('Roles: 2; not compared with the signatures, as the level recorded asks for none; ');
  });

  it('fails when the roles sign and no evidence is read', () => {
    expect(found(ssotOf([WRITER, READER, { id: 'PLANNER' }]), undefined)).toEqual([' PROOF-014 The evidence of the verification is to be signed (signsAs of WRITER, READER), and none is read: set the level of verification of ssot to signed or audited']);
    expect(found(ssotOf([{ id: 'PLANNER' }]), undefined)).toEqual([]);
  });

  it('takes the signatures of the evidence of what the requirement is now, whatever it rests on, and none of an earlier state', () => {
    const ledger = new Ledger();
    ledger.authored(withBlock(S1, 'before'), [], 'W');
    ledger.authored(S1, [], 'X');
    ledger.audit(S1, 'approved', 'Z');
    ledger.audit(S1, 'approved');
    const now = withPremise(S1, 'code', 'code 2');
    const judged = { state: now, evidence: ledger.evidence, signatures: ledger.signatures } as unknown as Parameters<typeof currentSignatures>[0];
    expect(currentSignatures(judged).map(({ role, key }) => `${role} ${key.at(-1)}`)).toEqual(['author X', 'audit Z']);
  });

  it('says how many pairs the keys tell, and which they do not', () => {
    const { issues, summary } = checkRoles(ssotOf(exampleRoles()), [signed([checked('author', 'one'), checked('audit', 'other')])])!;
    expect(issues).toEqual([]);
    expect(summary).toBe(
      'Roles: 10; that sign the evidence 6, held by people only (which no key tells) 1; checked signatures 2\n' +
        '  Pairs that one must not hold: 7; told by the keys 6, told by no signature 1 (ROLE-IMPLEMENTATION and ROLE-TEST)',
    );
  });

  it('says nothing without a role', () => {
    expect(checkRoles(ssotOf([]), [signed([])])).toBeUndefined();
  });
});

// @verifies ROLE-4-01
describe('the roles in check', { timeout: 60_000 }, () => {
  let output: string[];
  const ITEMS = { requirement: [{ id: 'FR-1', basis: [{ kind: 'decision', ref: 'r', note: 'n' }], acceptanceCriteria: [{ id: 'FR-1-01', verificationMethod: 'test' }] }] };
  const FILES = { 'src/a.ts': '// @implements FR-1\nexport const one = 1;\n', 'test/a.test.ts': "// @verifies FR-1-01\nit('is one', () => {});\n" };
  const SSOT = { fragments: [{ sources: ['src/**'], tests: ['test/**'] }], verification: { level: 'audited' } };
  const ROLE_FILES = {
    'contracts/role.contract.yaml': stringify({ id: 'speckeeper.role', version: '1.0.0', typeName: 'Role', schema: { type: 'object' } }),
    'role.yaml': [WRITER, READER].map((role) => stringify(role)).join('---\n'),
  };

  /** Runs `check` of a project whose evidence holds a signature of each role, of two keys, which nothing checked */
  const run = async (roles: boolean): Promise<string> => {
    output = [];
    for (const method of ['log', 'error'] as const) vi.spyOn(console, method).mockImplementation((...args) => void output.push(args.join(' ')));
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    writeSsotProject(directory, ITEMS, { ...FILES, 'speckeeper.config.yaml': stringify({ ssot: SSOT }), ...(roles ? ROLE_FILES : {}) });
    if (roles) {
      const config = readFileSync(join(directory, 'ssot.config.yaml'), 'utf-8');
      writeFileSync(join(directory, 'ssot.config.yaml'), `${config}  - files: [role.yaml]\n    contract: speckeeper.role@1.0.0\n`);
    }
    const config = await loadConfig(undefined, directory);
    const specs = await loadSsotSpecs(directory, config.ssot!);
    const { states } = await readStates(specs, await checkSsotInventory(specs, directory, config.ssot!, config.configFile), { rootDir: directory, settings: config.ssot! });
    const signature = '-----BEGIN SSH SIGNATURE-----\nAAAA\n-----END SSH SIGNATURE-----\n';
    const common = { target: 'FR-1', state: evidenceState(states.get('FR-1')!), tool: '1.0.0', recordedAt: 't' };
    const dir = join(directory, 'review/evidence');
    writeEvidence(dir, { ...common, kind: 'authored', from: [], signature: { role: 'author', key: KEYS.one, signature } });
    writeEvidence(dir, { ...common, kind: 'audit', result: 'approved', answers: [], signature: { role: 'audit', key: KEYS.other, signature } });
    await checkCommand(undefined, {});
    return output.join('\n');
  };

  it('fails for the signatures that are only written in the evidence', async () => {
    const text = await run(true);
    expect(text).toContain('[FR-1] PROOF-005 No evidence with a checked signature tells who made');
    expect(text).toMatch(/\[FR-1\] PROOF-002 The requirement awaits an audit: the approval of what it is now has no signature that is checked, and the level audited asks for that of another key \(review\/evidence\/FR-1\/audit-/);
    expect(text).toContain('Roles: 2; that sign the evidence 2, held by people only (which no key tells) 0; checked signatures 0');
    expect(process.exitCode).toBe(1);
    // one failure for one lack
    expect(text).not.toMatch(/PROOF-01[234]/);
    // @ts-expect-error -- what a file says of its own signature is no checked signature
    void ((): CheckedSignature => ({ target: 'FR-1', role: 'author', key: KEYS.one }));
  });

  it('says nothing of the roles to a project without one', async () => {
    const text = await run(false);
    expect(text).toContain('PROOF-005');
    expect(text).not.toMatch(/PROOF-01[234]|Roles:/);
  });
});
