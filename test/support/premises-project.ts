/** A project of one test, for what its requirements rest on: the files, the states of the requirements, and a change of a file between two readings */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { stringify } from 'yaml';
import { checkSsotInventory } from '../../src/core/ssot-inventory.js';
import { loadSsotSpecs } from '../../src/core/ssot-specs.js';
import { readStates, stateValue, type ProjectStates } from '../../src/review/state.js';
import { loadConfig } from '../../src/utils/config-loader.js';
import { writeSsotProject } from './ssot-project.js';

export type Files = Record<string, string>;

/** A requirement whose criterion is verified by a test, or by a look (`inspection`), which needs none */
export const requirement = (id: string, rest: object = {}, method = 'test') => ({
  id, name: id, description: `The need of ${id}.`, basis: [{ kind: 'decision', ref: 'r', note: 'n' }],
  acceptanceCriteria: [{ id: `${id}-01`, description: 'It is so.', verificationMethod: method, ...(method === 'test' ? {} : { evidence: ['docs/seen.md'] }) }], ...rest,
});

const json = (value: object): string => `${JSON.stringify(value, undefined, 2)}\n`;
/** What every project has: no package, the settings of TypeScript, and a record that criteria name */
const BASE: Files = {
  'package.json': json({ name: 'sample', version: '1.0.0', description: 'A sample.', type: 'module' }),
  'package-lock.json': json({ name: 'sample', version: '1.0.0', lockfileVersion: 3, packages: { '': { name: 'sample', version: '1.0.0' } } }),
  'tsconfig.json': json({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', strict: true } }),
  '.gitignore': 'node_modules/\ndist/\n',
  'docs/seen.md': 'seen\n',
};

export class PremisesProject {
  readonly directory = mkdtempSync(join(tmpdir(), 'speckeeper-premises-'));

  constructor(files: Files, { requirements = [requirement('FR-1'), requirement('FR-2')], design = [], settings = {} }: { requirements?: object[]; design?: object[]; settings?: object } = {}) {
    writeSsotProject(this.directory, { requirement: requirements, ...(design.length > 0 ? { design } : {}) }, { ...BASE, ...files });
    this.write('speckeeper.config.yaml', stringify({
      ssot: { fragments: [{ sources: ['src/**'], tests: ['test/**/*.test.ts'] }], verification: { level: 'recorded' }, ...settings },
    }));
    this.add();
  }

  remove(): void {
    rmSync(this.directory, { recursive: true, force: true });
  }

  write(path: string, content: string): void {
    mkdirSync(dirname(join(this.directory, path)), { recursive: true });
    writeFileSync(join(this.directory, path), content);
  }

  /** Takes a file away, and out of git */
  drop(path: string): void {
    rmSync(join(this.directory, path));
    this.add();
  }

  read(path: string): string {
    return readFileSync(join(this.directory, path), 'utf-8');
  }

  /** Tracks what is there; an ignored file stays ignored */
  add(): void {
    execFileSync('git', ['add', '-A'], { cwd: this.directory });
  }

  async states(): Promise<ProjectStates> {
    const config = await loadConfig(undefined, this.directory);
    const specs = await loadSsotSpecs(this.directory, config.ssot!);
    return readStates(specs, await checkSsotInventory(specs, this.directory, config.ssot!, config.configFile), { rootDir: this.directory, settings: config.ssot! });
  }

  /** The values of a requirement */
  async values(id = 'FR-1'): Promise<{ test: string; audit: string }> {
    const state = (await this.states()).states.get(id)!;
    return { test: stateValue(state, 'test'), audit: stateValue(state, 'audit') };
  }

  /**
   * Which values of a requirement are others while the text `from` of a file is `to`: the file is then as it was. The text has to be there once, so that a
   * case that changes nothing is found. A file that is not there is made for `from` ''.
   */
  async alters([path, from, to]: Change, id = 'FR-1'): Promise<'both' | 'test' | 'audit' | 'none'> {
    const before = await this.values(id);
    const content = from === '' ? undefined : this.read(path);
    if (content !== undefined && content.split(from).length !== 2) throw new Error(`${path} does not hold once: ${from}`);
    this.write(path, content === undefined ? to : content.replace(from, () => to));
    this.add();
    const after = await this.values(id);
    if (content === undefined) rmSync(join(this.directory, path));
    else this.write(path, content);
    this.add();
    const [test, audit] = [before.test !== after.test, before.audit !== after.audit];
    return test && audit ? 'both' : test ? 'test' : audit ? 'audit' : 'none';
  }
}

/** A change of a file: the path, the text that is replaced, and the new one */
export type Change = [path: string, from: string, to: string];
