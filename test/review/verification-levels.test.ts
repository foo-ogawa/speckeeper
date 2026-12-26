/**
 * The levels of `ssot.verification` (`recorded`, `signed`, `audited`): which signatures `check` asks the records for.
 *
 * Test design:
 *  - Question 1: does each level fail for exactly the signatures that it asks for, and compare the records with what is there at every level? Source: FR-022-02 and VERIFY-9. Method: `check` of a
 *    project with one record, at each level, with checked signatures of the author, of an audit by another key and of one by the same key. No command checks a signature yet, so the one place that gives the checked ones
 *    (src/review/signatures.ts) is replaced here. Criterion: the codes and the exit code. Negative control: a change of the code fails at every level.
 *  - Question 2: does `recorded` say that no signature is asked for, near the head of the summary and in the JSON, and count no unsigned record as verified? Source: VERIFY-9. Method: the
 *    text before the other lines of the summary, and the JSON.
 *  - Question 3: is a value that is no level an error that names the three? Source: VERIFY-9. Method: `true`, `false` and a wrong name.
 *  - Question 4: are the roles compared only at the levels that ask for signatures, and is one lack one failure? Source: ROLE-3, VERIFY-9. Method: the same with two roles that sign.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';
import { checkSsotInventory } from '../../src/core/ssot-inventory.js';
import { loadSsotSpecs } from '../../src/core/ssot-specs.js';
import type { CheckReport } from '../../src/generated/types.js';
import { recordPath, writeRecord } from '../../src/review/record.js';
import { verificationRecord, verificationUnits } from '../../src/review/verification.js';
import { loadConfig } from '../../src/utils/config-loader.js';
import { writeSsotProject } from '../support/ssot-project.js';

const given = vi.hoisted(() => ({ signatures: [] as object[] }));
vi.mock('../../src/review/signatures.js', () => ({ checkedSignatures: () => given.signatures }));

/** `author A`: a checked signature of the author by the key A */
const signed = (...entries: string[]) => entries.map((entry) => ({ target: 'FR-1', role: entry.split(' ')[0], key: `SHA256:${entry.split(' ')[1]!.repeat(43)}` }));
const ITEMS = { requirement: [{ id: 'FR-1', basis: [{ kind: 'decision', ref: 'r', note: 'n' }], acceptanceCriteria: [{ id: 'FR-1-01', verificationMethod: 'test' }] }] };
const FILES = { 'src/a.ts': '// @implements FR-1\nexport const one = 1;\n', 'test/a.test.ts': "// @verifies FR-1-01\nit('is one', () => {});\n" };
const ROLES = [{ id: 'WRITER', signsAs: 'author' }, { id: 'READER', signsAs: 'audit', separatedFrom: [{ target: 'WRITER' }] }];

// @verifies VERIFY-9-01, VERIFY-9-02, FR-022-02
describe('the levels of ssot.verification', { timeout: 60_000 }, () => {
  let directory: string;
  let output: string[];
  const configure = (verification: unknown): void =>
    writeFileSync(join(directory, 'speckeeper.config.yaml'), stringify({ ssot: { fragments: [{ sources: ['src/**'], tests: ['test/**'] }], verification } }));
  const check = async (options: { format?: 'json' } = {}): Promise<string> => {
    output.length = 0;
    process.exitCode = undefined;
    await checkCommand(undefined, options);
    return output.join('\n');
  };
  /** The codes of the failures at a level with the checked signatures, and the exit code */
  const codesAt = async (level: string, ...entries: string[]): Promise<string> => {
    configure(level);
    given.signatures = signed(...entries);
    const codes = [...(await check()).matchAll(/✗ (?:\[\S+\] )?((?:VERIFY|SIGNER|CHANGE)-\d+)/g)].map(([, code]) => code);
    return `${codes.join(' ')}${codes.length > 0 ? ' ' : ''}exit ${process.exitCode ?? 0}`;
  };
  const addRoles = (): void => {
    writeFileSync(join(directory, 'contracts/role.contract.yaml'), stringify({ id: 'speckeeper.role', version: '1.0.0', typeName: 'Role', schema: { type: 'object' } }));
    writeFileSync(join(directory, 'role.yaml'), ROLES.map((role) => stringify(role)).join('---\n'));
    const file = join(directory, 'ssot.config.yaml');
    writeFileSync(file, `${readFileSync(file, 'utf-8')}  - files: [role.yaml]\n    contract: speckeeper.role@1.0.0\n`);
  };

  beforeEach(async () => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-levels-'));
    output = [];
    given.signatures = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation((...args) => void output.push(args.join(' ')));
    writeSsotProject(directory, ITEMS, FILES);
    configure('recorded');
    const config = await loadConfig(undefined, directory);
    const specs = await loadSsotSpecs(directory, config.ssot!);
    const units = verificationUnits(specs, await checkSsotInventory(specs, directory, config.ssot!, config.configFile)).get('FR-1')!;
    writeRecord(recordPath(join(directory, 'review'), 'verification', 'FR-1'), verificationRecord('FR-1', units, 't'));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });

  it.each([
    ['without a signature', [], 'exit 0', 'VERIFY-004 exit 1', 'VERIFY-004 exit 1'],
    ['signed by its author', ['author A'], 'exit 0', 'exit 0', 'VERIFY-006 exit 1'],
    ['audited by the key of its author', ['author A', 'audit A'], 'exit 0', 'exit 0', 'VERIFY-006 exit 1'],
    ['audited by another key', ['author A', 'audit B'], 'exit 0', 'exit 0', 'exit 0'],
    ['audited, and signed by no author', ['audit B'], 'exit 0', 'VERIFY-004 exit 1', 'VERIFY-004 exit 1'],
  ])('asks a record %s for what the level names', async (_what, entries, recorded, signedLevel, audited) => {
    expect([await codesAt('recorded', ...entries), await codesAt('signed', ...entries), await codesAt('audited', ...entries)]).toEqual([recorded, signedLevel, audited]);
  });

  it('compares the records with what is there at every level', async () => {
    writeFileSync(join(directory, 'src/a.ts'), FILES['src/a.ts'].replace('= 1', '= 2'));
    for (const level of ['recorded', 'signed', 'audited']) expect(await codesAt(level, 'author A', 'audit B'), level).toBe('VERIFY-002 exit 1');
  });

  it('says before the other counts which signatures the level asks for and how many records have none, and calls no unsigned record verified', async () => {
    const lines = async (level: string) => {
      configure(level);
      return (await check()).split('\n').filter((line) => /Verification|Annotations|Requirements:/.test(line)).map((line) => line.trim());
    };
    const recorded = await lines('recorded');
    expect(recorded[0]).toBe('Verification level: recorded (no signature is asked for: 1 of 1 requirements have a record without the signature of its author)');
    expect(recorded.at(-1)).toMatch(/^Verification: requirements 1; verified 0, .* without a signature 1,/);
    expect((await lines('signed'))[0]).toBe('Verification level: signed (the signature of the author is asked for: 1 of 1 requirements have a record without the signature of its author)');
    expect((await lines('audited'))[0]).toBe('Verification level: audited (the signatures of the author and of an audit by another key are asked for: 1 of 1 requirements have a record without the signature of its author)');
    configure('recorded');
    const { success, verification } = JSON.parse((await check({ format: 'json' })).replace(/^[^{]*/, '')) as CheckReport;
    expect([success, verification!.level, verification!.unsigned, verification!.requirements.map(({ state }) => state)]).toEqual([true, 'recorded', 1, ['unsigned']]);
    // a record that is stale has no signature either
    writeFileSync(join(directory, 'src/a.ts'), FILES['src/a.ts'].replace('= 1', '= 2'));
    expect((await lines('recorded'))[0]).toContain('1 of 1 requirements have a record without the signature of its author');
  });

  it.each([true, false, 'audit'])('refuses the value %s, and names the levels', async (value) => {
    configure(value);
    expect(await check()).toContain(`ssot.verification is ${JSON.stringify(value)}: write one of recorded, signed, audited`);
    expect(process.exitCode).toBe(1);
  });

  it('compares the roles with the signatures at the levels that ask for them, with one failure for one lack', async () => {
    addRoles();
    expect([await codesAt('recorded'), await codesAt('signed'), await codesAt('audited')]).toEqual(['exit 0', 'SIGNER-002 exit 1', 'SIGNER-002 exit 1']);
    expect(await codesAt('recorded', 'author A', 'audit A')).toBe('exit 0');
    expect(output.join('\n')).toContain('Roles: 2; not compared with the signatures, as the level recorded asks for none');
    expect([await codesAt('signed', 'author A'), await codesAt('audited', 'author A')]).toEqual(['SIGNER-002 exit 1', 'SIGNER-002 exit 1']);
    expect([await codesAt('signed', 'author A', 'audit B'), await codesAt('audited', 'author A', 'audit B')]).toEqual(['exit 0', 'exit 0']);
    // one key for both, which the roles are to be held apart from
    expect([await codesAt('signed', 'author A', 'audit A'), await codesAt('audited', 'author A', 'audit A')]).toEqual(['SIGNER-001 exit 1', 'SIGNER-001 exit 1']);
  });
});
