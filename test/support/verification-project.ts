/** A project of one test with `ssot.verification`, and what a person or a job does with it: the check, the packets with their answers, and a run of the tests with its state */
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, vi } from 'vitest';
import { parse, stringify } from 'yaml';
import { checkCommand, type CheckCommandOptions } from '../../src/cli/check.js';
import { reviewCommand, reviewIngestCommand, type ReviewCommandOptions } from '../../src/cli/review.js';
import type { CheckReport } from '../../src/generated/types.js';
import { readEvidence, type NamedEvidence } from '../../src/review/evidence.js';
import { PremisesProject, type Files } from './premises-project.js';

export interface EmittedPacket { check: string; kind: string; target: string; packetHash: string; packet: string; result: string; text: string; form: Record<string, unknown> }

export const AT = '2026-01-02T03:04:05.000Z';
export const RESULTS = [{ file: 'build/results.json', tests: ['test/**/*.test.ts'], testedState: 'build/state.json' }];

export class VerificationProject extends PremisesProject {
  readonly output: string[] = [];
  /** The time at which the answers are taken */
  at = AT;

  /** `ssot` are the settings besides the fragments, `verification` and the results, which a run of `runTests` writes */
  constructor(files: Files, { requirements, design, ssot = {} }: { requirements?: object[]; design?: object[]; ssot?: object } = {}) {
    super({ ...files, '.gitignore': 'node_modules/\nbuild/\npackets/\n' }, {
      ...(requirements === undefined ? {} : { requirements }), ...(design === undefined ? {} : { design }), settings: { verification: { level: 'recorded' }, results: RESULTS, ...ssot },
    });
    vi.spyOn(process, 'cwd').mockReturnValue(this.directory);
    for (const method of ['log', 'error'] as const) vi.spyOn(console, method).mockImplementation((...args) => void this.output.push(args.join(' ')));
  }

  /** Replaces a text that is there once */
  edit(path: string, from: string, to: string): void {
    const content = this.read(path);
    if (content.split(from).length !== 2) throw new Error(`${path} does not hold once: ${from}`);
    this.write(path, content.replace(from, () => to));
  }

  configure(change: (config: { ssot: Record<string, unknown>; review?: object }) => void): void {
    const config = parse(this.read('speckeeper.config.yaml')) as Parameters<typeof change>[0];
    change(config);
    this.write('speckeeper.config.yaml', stringify(config));
  }

  async check(options: CheckCommandOptions = {}): Promise<string> {
    this.output.length = 0;
    process.exitCode = undefined;
    this.add();
    await checkCommand(undefined, options);
    return this.output.join('\n');
  }

  async report(): Promise<CheckReport> {
    const text = await this.check({ format: 'json' });
    return JSON.parse(text.slice(text.indexOf('{\n'))) as CheckReport;
  }

  /** What each requirement lacks, sorted */
  async lacks(): Promise<Record<string, string[]>> {
    return Object.fromEntries((await this.report()).verification!.requirements.map(({ id, lacks }) => [id, [...lacks].sort()]));
  }

  /** The failures of the verification: `<requirement> <code> <message>` */
  async failures(): Promise<string[]> {
    return (await this.check()).split('\n').flatMap((line) => /✗ (?:\[(\S+)\] )?(PROOF-\d+) (.*)$/.exec(line)?.slice(1, 4).filter((part) => part !== undefined).join(' ') ?? []);
  }

  private environment() {
    return { cwd: this.directory, env: {}, loadRuntime: () => Promise.reject(new Error('no runtime')), now: () => new Date(this.at) };
  }

  review(options: ReviewCommandOptions): Promise<number> {
    this.add();
    this.output.length = 0;
    return reviewCommand(options, this.environment());
  }

  ingest(): Promise<number> {
    this.output.length = 0;
    return reviewIngestCommand('packets', {}, this.environment());
  }

  /** The packets that are written into an empty folder, each with its text and the form of its answer */
  async emit(options: ReviewCommandOptions = {}): Promise<EmittedPacket[]> {
    rmSync(join(this.directory, 'packets'), { recursive: true, force: true });
    expect(await this.review({ emit: 'packets', ...options }), this.output.join('\n')).toBe(0);
    const { packets } = parse(this.read('packets/index.yaml')) as { packets: EmittedPacket[] };
    return packets.map((packet) => {
      const text = this.read(join('packets', packet.packet));
      return { ...packet, text, form: parse(/```yaml\n([\s\S]*?)```/.exec(text)![1]!) as Record<string, unknown> };
    });
  }

  /** Answers the packets of a kind by their forms with `rest`, and takes the answers; returns the exit code */
  async answer(kind: string, rest: object, targets?: string[]): Promise<number> {
    for (const packet of await this.emit()) if (packet.kind === kind && targets?.includes(packet.target) !== false) this.write(join('packets', packet.result), stringify({ ...packet.form, ...rest }));
    return this.ingest();
  }

  /** Runs the tests as a job does: the state first, and then the results by the titles of the tests of each file, which are written by hand here */
  async runTests(titles: Record<string, string[]>, failed: string[] = []): Promise<void> {
    this.write('build/state.json', JSON.stringify(await this.report()));
    const testResults = Object.entries(titles).map(([file, of]) => ({
      name: join(this.directory, file), status: 'passed', assertionResults: of.map((title) => ({ ancestorTitles: [], title, fullName: title, status: failed.includes(title) ? 'failed' : 'passed' })),
    }));
    this.write('build/results.json', JSON.stringify({ testResults }));
  }

  evidence(id: string): NamedEvidence[] {
    return readEvidence(join(this.directory, 'review/evidence'), id).evidence;
  }

  /** The files of the evidence with their contents */
  files(): Record<string, string> {
    const folder = join(this.directory, 'review/evidence');
    if (!existsSync(folder)) return {};
    return Object.fromEntries(readdirSync(folder, { recursive: true, encoding: 'utf-8' }).filter((path) => path.endsWith('.yaml')).sort().map((path) => [path, readFileSync(join(folder, path), 'utf-8')]));
  }
}
