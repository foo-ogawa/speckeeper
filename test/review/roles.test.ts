/**
 * The roles (`speckeeper.role`) and what `check` compares them with (src/review/roles.ts, ssot/standard/role.contract.yaml).
 *
 * Test design:
 *  - Question 1: can the roles of a team, those that one must not hold together, and a role that people alone hold be written as Instances of the shipped
 *    Contract, and is a role that breaks its form refused? Source: ROLE-2. Method: the example of the README (ten roles) and one fault at a time, through
 *    ssot-contracts. Criterion: exit code 0; exactly the violation of the fault.
 *  - Question 2: does one key that signed one record as two roles to be held apart fail, and a record that lacks the signature of a role? Source: ROLE-3. Method:
 *    checked signatures given to the function itself, as no command checks one yet. Criterion: the code, the requirement, the key and the roles. Negative controls: two keys; one key as two roles
 *    that may be one; one key on the records of two requirements.
 *  - Question 3: does a signature that is only written in a record count for nothing? Source: ROLE-4. Method: `check` of a project whose record holds a signature of each role, of two keys.
 *    Criterion: it fails for both roles, exit code 1.
 *  - Question 4: does the check say what it cannot tell, and nothing at all without roles? Source: ROLE-3. Method: the summary, for the example and for a project without a role.
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseAllDocuments, stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';
import { checkSsotInventory } from '../../src/core/ssot-inventory.js';
import { loadSsotSpecs, type SsotSpecs } from '../../src/core/ssot-specs.js';
import { recordPath, writeRecord, type SignatureRole } from '../../src/review/record.js';
import { checkRoles } from '../../src/review/roles.js';
import type { CheckedSignature } from '../../src/review/signatures.js';
import { verificationRecord, verificationUnits, type VerificationState } from '../../src/review/verification.js';
import { loadConfig } from '../../src/utils/config-loader.js';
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
    ['a signature that the records do not have', (role) => { role('ROLE-PLAN').signsAs = 'release'; }, 'schema:ROLE-PLAN'],
    ['a field that is not declared', (role) => { role('ROLE-PLAN').model = 'x'; }, 'schema:ROLE-PLAN'],
  ])('negative control: refuses %s', (_, change, error) => {
    expect(violations(change)).toEqual({ status: 1, errors: [error] });
  });
});

const KEYS = { one: `SHA256:${'A'.repeat(43)}`, other: `SHA256:${'B'.repeat(43)}` };
/** A signature as the check of the signatures gives it: only a test makes one by hand */
const checked = (role: SignatureRole, key: keyof typeof KEYS, target = 'FR-1', roleId?: string) => ({ role, key: KEYS[key], target, roleId }) as unknown as CheckedSignature;
const record = (id = 'FR-1', state: VerificationState = 'unverified') => ({ id, state, file: `review/verification/${id}.yaml` });
const ssotOf = (roles: Role[]) => ({ items: new Map(roles.map((role) => [role.id, { contract: 'speckeeper.role', fields: role }])) }) as unknown as SsotSpecs;
const WRITER: Role = { id: 'WRITER', signsAs: 'author' };
const READER: Role = { id: 'READER', signsAs: 'audit', separatedFrom: [{ target: 'WRITER' }] };

// @verifies ROLE-3-01, ROLE-3-02, ROLE-3-03
describe('the roles and the checked signatures of the records', () => {
  const found = (...[specs, records, signatures]: Parameters<typeof checkRoles>) => checkRoles(specs, records, signatures, 'signed')!.issues.map(({ code, specId, message }) => `${specId ?? ''} ${code} ${message}`);

  it.each<[string, Role[]]>([
    ['the one side', [WRITER, READER]],
    ['the other side', [{ ...WRITER, separatedFrom: [{ target: 'READER' }] }, { id: 'READER', signsAs: 'audit' }]],
    ['both sides', [{ ...WRITER, separatedFrom: [{ target: 'READER' }] }, READER]],
  ])('fails for one key that signed as two roles to be held apart, written on %s', (_, roles) => {
    expect(found(ssotOf(roles), [record()], [checked('author', 'one'), checked('audit', 'one')])).toEqual([
      `FR-1 SIGNER-001 One key (${KEYS.one}) signed the record as author and as audit (review/verification/FR-1.yaml), and one must not hold both roles: READER and WRITER`,
    ]);
  });

  it('fails for the key that holds both, whoever else signed', () => {
    expect(found(ssotOf([WRITER, READER]), [record()], [checked('author', 'other'), checked('author', 'one'), checked('audit', 'one')])).toHaveLength(1);
  });

  it('passes two keys, one key as two roles that may be one, and one key on two records', () => {
    expect(found(ssotOf([WRITER, READER]), [record()], [checked('author', 'one'), checked('audit', 'other')])).toEqual([]);
    expect(found(ssotOf([WRITER, { id: 'READER', signsAs: 'audit' }]), [record()], [checked('author', 'one'), checked('audit', 'one')])).toEqual([]);
    const two = [checked('author', 'one'), checked('audit', 'other'), checked('author', 'other', 'FR-2'), checked('audit', 'one', 'FR-2')];
    expect(found(ssotOf([WRITER, READER]), [record('FR-1'), record('FR-2')], two)).toEqual([]);
  });

  it('tells two roles of one kind of signature by the roles that the signatures name, and a role of another kind by its name when there is one', () => {
    const tester: Role = { id: 'TESTER', signsAs: 'author', separatedFrom: [{ target: 'WRITER' }] };
    const roles = ssotOf([WRITER, tester, READER]);
    const audit = checked('audit', 'other');
    const as = (roleId: string, key: keyof typeof KEYS) => checked('author', key, 'FR-1', roleId);
    expect(found(roles, [record()], [as('WRITER', 'one'), as('TESTER', 'one'), audit])).toEqual([
      `FR-1 SIGNER-001 One key (${KEYS.one}) signed the record as author of two roles (review/verification/FR-1.yaml), and one must not hold both roles: TESTER and WRITER`,
    ]);
    // the signature of TESTER by the key of the audit is of no role that READER is held apart from
    expect(found(roles, [record()], [as('WRITER', 'one'), as('TESTER', 'other'), audit])).toEqual([]);
    expect(found(roles, [record()], [as('WRITER', 'other'), as('TESTER', 'one'), audit])).toEqual([expect.stringContaining('as author and as audit (review/verification/FR-1.yaml), and one must not hold both roles: READER and WRITER')]);
    // without the names, one key as both tells nothing, and the summary says so
    const summary = (...signatures: CheckedSignature[]) => /told by.*/.exec(checkRoles(roles, [record()], [...signatures, audit], 'signed')!.summary)![0];
    expect(found(roles, [record()], [checked('author', 'one'), checked('author', 'one'), audit])).toEqual([]);
    expect(summary(checked('author', 'one'))).toBe('told by the keys 1, told by no signature 1 (TESTER and WRITER)');
    expect(summary(as('WRITER', 'one'), checked('author', 'one'))).toBe('told by the keys 1, told by no signature 1 (TESTER and WRITER)');
    expect(summary(as('WRITER', 'one'), as('TESTER', 'other'))).toBe('told by the keys 2, told by no signature 0');
  });

  it('fails for a record without the signature of a role, and names the roles', () => {
    const roles = ssotOf([WRITER, READER, { id: 'UPDATER', signsAs: 'audit' }, { id: 'PLANNER' }]);
    expect(found(roles, [record()], [checked('author', 'one')])).toEqual(['FR-1 SIGNER-002 The record has no checked signature as audit (READER, UPDATER) (review/verification/FR-1.yaml)']);
    expect(found(roles, [record()], [])).toEqual(['FR-1 SIGNER-002 The record has no checked signature as author (WRITER), audit (READER, UPDATER) (review/verification/FR-1.yaml)']);
    // the author signs every record, also where no role says so
    expect(found(ssotOf([{ id: 'READER', signsAs: 'audit' }]), [record()], [checked('audit', 'one')])).toEqual(['FR-1 SIGNER-002 The record has no checked signature as author (review/verification/FR-1.yaml)']);
    // the signature of another record is none of this one
    expect(found(roles, [record()], [checked('author', 'one'), checked('audit', 'other', 'FR-2')])).toHaveLength(1);
  });

  it.each<VerificationState>(['missing', 'damaged', 'stale'])('asks no signature of a record that is %s, which fails for that', (state) => {
    expect(found(ssotOf([WRITER, READER]), [record('FR-1', state)], [])).toEqual([]);
  });

  it('fails when the roles sign and no record is read', () => {
    expect(found(ssotOf([WRITER, READER, { id: 'PLANNER' }]), undefined, [])).toEqual([' SIGNER-003 The records of the verification are to be signed (signsAs of WRITER, READER), and no record is read: set verification of ssot to signed or audited']);
    expect(found(ssotOf([{ id: 'PLANNER' }]), undefined, [])).toEqual([]);
  });

  it('says how many pairs the keys tell, and which they do not', () => {
    const { issues, summary } = checkRoles(ssotOf(exampleRoles()), [record()], [checked('author', 'one'), checked('audit', 'other')], 'signed')!;
    expect(issues).toEqual([]);
    expect(summary).toBe(
      'Roles: 10; that sign the records 6, held by people only (which no key tells) 1; checked signatures 2\n' +
        '  Pairs that one must not hold: 7; told by the keys 6, told by no signature 1 (ROLE-IMPLEMENTATION and ROLE-TEST)',
    );
  });

  it('says nothing without a role', () => {
    expect(checkRoles(ssotOf([]), [record()], [], 'signed')).toBeUndefined();
  });
});

// @verifies ROLE-4-01
describe('the roles in check', { timeout: 60_000 }, () => {
  let output: string[];
  const ITEMS = { requirement: [{ id: 'FR-1', basis: [{ kind: 'decision', ref: 'r', note: 'n' }], acceptanceCriteria: [{ id: 'FR-1-01', verificationMethod: 'test' }] }] };
  const FILES = { 'src/a.ts': '// @implements FR-1\nexport const one = 1;\n', 'test/a.test.ts': "// @verifies FR-1-01\nit('is one', () => {});\n" };
  const SSOT = { fragments: [{ sources: ['src/**'], tests: ['test/**'] }], verification: 'signed' };
  const ROLE_FILES = {
    'contracts/role.contract.yaml': stringify({ id: 'speckeeper.role', version: '1.0.0', typeName: 'Role', schema: { type: 'object' } }),
    'role.yaml': [WRITER, READER].map((role) => stringify(role)).join('---\n'),
  };

  /** Runs `check` of a project whose record holds a signature of each role, of two keys, which nothing checked */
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
    const units = verificationUnits(specs, await checkSsotInventory(specs, directory, config.ssot!, config.configFile)).get('FR-1')!;
    const file = recordPath(join(directory, 'review'), 'verification', 'FR-1');
    mkdirSync(dirname(file), { recursive: true });
    const signature = '-----BEGIN SSH SIGNATURE-----\nAAAA\n-----END SSH SIGNATURE-----\n';
    writeRecord(file, { ...verificationRecord('FR-1', units, 't'), signatures: [{ role: 'author', key: KEYS.one, signature }, { role: 'audit', key: KEYS.other, signature }] });
    await checkCommand(undefined, {});
    return output.join('\n');
  };

  it('fails for the roles whose signatures are only written in the record', async () => {
    const text = await run(true);
    expect(text).toContain('[FR-1] SIGNER-002 The record has no checked signature as author (WRITER), audit (READER) (review/verification/FR-1.yaml)');
    expect(text).toContain('Roles: 2; that sign the records 2, held by people only (which no key tells) 0; checked signatures 0');
    expect(process.exitCode).toBe(1);
    // one failure for one lack
    expect(text).not.toContain('VERIFY-004');
  });

  it('says nothing of the roles to a project without one', async () => {
    const text = await run(false);
    expect(text).toContain('VERIFY-004');
    expect(text).not.toMatch(/SIGNER|Roles:/);
  });
});
