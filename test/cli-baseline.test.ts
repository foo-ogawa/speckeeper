/**
 * The behaviour of the CLI, command by command: exit code, stdout, stderr and the files written, compared with the records under
 * test/fixtures/cli-baseline/records. Only the input and the output of the CLI are used, so the same test holds after the implementation
 * behind it is replaced.
 *
 * test/support/global-setup.ts bundles the current sources; after a change to the package entries, run `npm run build` first. To record again after an intended change: `UPDATE_BASELINE=1 npx vitest run test/cli-baseline.test.ts`.
 *
 * Every run is offline. The LLM commands run with --show-prompt and with the mock adapter; a real adapter is not run.
 */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { bundle, normalize, recorded, recordFile, repoRoot, runCli, temporaryBase, tree, updating, withoutStack } from './support/baseline.ts';

const fixtures = join(repoRoot, 'test', 'fixtures', 'cli-baseline');
const records = join(fixtures, 'records');

interface Step {
  args: string[];
  stdin?: string;
  env?: Record<string, string>;
  /** The directory the command runs in, relative to the project */
  cwd?: string;
  /** Changes the project before the command runs */
  before?: (directory: string) => void;
}

interface Case {
  name: string;
  /** What the project holds before the first step: the design of fixtures/app (default), nothing, or the Contracts of fixtures/ssot */
  project: 'app' | 'empty' | 'ssot';
  setup?: (directory: string) => void;
  steps: Step[];
  /** The package the CLI is run from, when it is not this repository */
  bin?: () => string;
}

const write = (directory: string, path: string, content: string): void => {
  mkdirSync(dirname(join(directory, path)), { recursive: true });
  writeFileSync(join(directory, path), content);
};
const replace = (directory: string, path: string, find: string, replacement: string): void => {
  const text = readFileSync(join(directory, path), 'utf8');
  if (!text.includes(find)) throw new Error(`${path} does not contain: ${find}`);
  writeFileSync(join(directory, path), text.replace(find, replacement));
};

/** The packages a design module of a project imports. */
function linkPackages(directory: string): void {
  mkdirSync(join(directory, 'node_modules'), { recursive: true });
  symlinkSync(repoRoot, join(directory, 'node_modules', 'speckeeper'));
  symlinkSync(join(repoRoot, 'node_modules', 'zod'), join(directory, 'node_modules', 'zod'));
}

const words = (line: string): string[] => line.split(' ').filter((word) => word !== '');
/** A case of one command in the project `app`. */
const one = (name: string, line: string, rest: Partial<Case> & Omit<Step, 'args'> = {}): Case => {
  const { project = 'app', setup, bin, ...step } = rest;
  return { name, project, ...(setup ? { setup } : {}), ...(bin ? { bin } : {}), steps: [{ args: words(line), ...step }] };
};
const sequence = (name: string, project: Case['project'], lines: (string | (Omit<Step, 'args'> & { line: string }))[], setup?: Case['setup']): Case => ({
  name,
  project,
  ...(setup ? { setup } : {}),
  steps: lines.map((entry) => {
    if (typeof entry === 'string') return { args: words(entry) };
    const { line, ...step } = entry;
    return { args: words(line), ...step };
  }),
});

const contract = parse(readFileSync(join(repoRoot, 'cli-contract.yaml'), 'utf8')) as {
  command_sets: Record<string, { commands: Record<string, { arguments?: { required?: boolean }[] }> }>;
};
const commands = Object.values(contract.command_sets).flatMap((set) => Object.entries(set.commands));

/** For every command of cli-contract.yaml: its help, an option it does not have, and the policy of --introspect. */
function declaredCases(id: string, required: number): Case[] {
  const command = id.split('.').join(' ');
  return [
    one('--help', `${command} --help`, { project: 'empty' }),
    one('unknown option', `${command} --no-such-option`, { project: 'empty' }),
    one('--introspect', `${command}${' x'.repeat(required)} --introspect`, { project: 'empty' }),
  ];
}

const impactInput = JSON.stringify({ target: 'REQ-001', targetType: 'requirement', impactedNodes: [{ id: 'UC-001', type: 'usecase', depth: 1, impactType: 'direct' }] });

/** The project app with requirements written as SSOT Instances. */
function ssotRequirements(directory: string): void {
  cpSync(join(repoRoot, 'ssot', 'standard'), join(directory, 'contracts'), { recursive: true });
  write(directory, 'ssot.config.yaml', stringify({ contracts: ['contracts'], instances: [{ files: ['fr.yaml'], contract: 'speckeeper.functional-requirement@1.0.0' }] }));
  const relationTypes = ['implements', 'satisfies', 'refines', 'verifies', 'verifiedBy', 'dependsOn', 'uses', 'includes', 'traces', 'relatedTo'];
  const requirement = (id: string, dependsOn: string[]) => ({
    id,
    level: 'L1',
    name: id,
    description: id,
    type: 'functional',
    priority: 'must',
    acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
    ...Object.fromEntries(relationTypes.map((type) => [`${type}Targets`, type === 'dependsOn' ? dependsOn : []])),
    relationNotes: dependsOn.map((target) => ({ type: 'dependsOn', target })),
  });
  write(directory, 'fr.yaml', [requirement('FR-101', []), requirement('FR-102', ['FR-101'])].map((spec) => stringify(spec)).join('---\n'));
  replace(directory, 'speckeeper.config.ts', "projectName: 'baseline',", "projectName: 'baseline',\n  ssot: {},");
  write(directory, 'src/ssot.ts', '// @implements FR-101 and NO-999\nexport {};\n');
}

/** Writes an empty result for every packet `review --emit packets` wrote. */
function answerPackets(directory: string): void {
  const index = parse(readFileSync(join(directory, 'packets', 'index.yaml'), 'utf8')) as { packets: { packetHash: string; result: string }[] };
  for (const packet of index.packets) write(directory, `packets/${packet.result}`, stringify({ packetHash: packet.packetHash, output: { findings: [] } }));
}

/** The bundle in a package that has every dependency of this repository except the optional LLM runtime. */
function bundleWithoutRuntime(base: string): string {
  const directory = join(base, 'without-runtime');
  mkdirSync(join(directory, 'node_modules'), { recursive: true });
  for (const name of readdirSync(join(repoRoot, 'node_modules'))) {
    if (name !== '@aaac') symlinkSync(join(repoRoot, 'node_modules', name), join(directory, 'node_modules', name));
  }
  cpSync(bundle, join(directory, 'speckeeper.bundle.mjs'));
  return join(directory, 'speckeeper.bundle.mjs');
}

let base: string;

/** The cases of the LLM commands that are built on the design. */
function llmCases(command: string, argument = ''): Case[] {
  const run = `${command}${argument}`;
  return [
    one('--show-prompt', `${run} --show-prompt`),
    one('mock adapter', `${run} --adapter mock`),
    one('mock adapter, text report to a file, --fail-on critical', `${run} --adapter mock --report-format text --output report.txt --fail-on critical`),
    one('--adapter outside the enum', `${run} --adapter other`),
    one('--fail-on outside the enum', `${run} --fail-on other`),
    one('--report-format outside the enum', `${run} --report-format other`),
    one('--config of a file that does not exist', `${run} --config missing.ts --show-prompt`),
  ];
}

const cases: Record<string, Case[]> = {
  global: [
    one('--version', '--version', { project: 'empty' }),
    one('-V', '-V', { project: 'empty' }),
    one('--help', '--help', { project: 'empty' }),
    one('-h', '-h', { project: 'empty' }),
    one('no command', '', { project: 'empty' }),
    one('help', 'help', { project: 'empty' }),
    one('help lint', 'help lint', { project: 'empty' }),
    one('help of an unknown command', 'help nope', { project: 'empty' }),
    one('unknown command', 'nope', { project: 'empty' }),
    one('misspelled command', 'lnt', { project: 'empty' }),
    one('unknown option', '--no-such-option', { project: 'empty' }),
    one('misspelled option', 'lint --stict', { project: 'empty' }),
    one('excess argument', 'lint extra', { project: 'empty' }),
    one('option without its value', 'lint --format', { project: 'empty' }),
    one('ssot without a command', 'ssot', { project: 'empty' }),
    one('ssot --help', 'ssot --help', { project: 'empty' }),
    one('unknown command of ssot', 'ssot nope', { project: 'empty' }),
  ],
  extract: [
    one('--help', 'extract --help', { project: 'empty' }),
    one('no command ID', 'extract', { project: 'empty' }),
    one('one command', 'extract lint', { project: 'empty' }),
    one('a command and its subcommands', 'extract review', { project: 'empty' }),
    one('unknown command ID', 'extract nope', { project: 'empty' }),
    one('--all', 'extract --all', { project: 'empty' }),
    one('--all --no-include-meta', 'extract --all --no-include-meta', { project: 'empty' }),
    one('--all --format json', 'extract --all --format json', { project: 'empty' }),
  ],
  init: [
    sequence('a new project, then lint, build, drift and check', 'empty', ['init', 'lint', 'build', 'build', 'drift --fail-on-drift', 'check', 'review --dry-run'], linkPackages),
    sequence('an initialized project', 'empty', ['init', 'init', 'init --force']),
    sequence('--format yaml, then lint', 'empty', ['init --format yaml', 'lint'], linkPackages),
    one('a project with a package.json', 'init', { project: 'empty', setup: (directory) => write(directory, 'package.json', '{}\n') }),
    one('--format outside the enum', 'init --format xml', { project: 'empty' }),
  ],
  build: [
    sequence('build and build again', 'app', ['build', 'build --verbose']),
    one('--output', 'build --output out'),
    one('--config', 'build --config speckeeper.config.ts'),
    one('--config of a file that does not exist', 'build --config missing.ts'),
    one('a config that throws', 'build', { setup: (directory) => write(directory, 'speckeeper.config.ts', "throw new Error('broken config');\n") }),
    one('a config that is not an object', 'build', { project: 'empty', setup: (directory) => write(directory, 'speckeeper.config.yaml', '[]\n') }),
    one('no model registered', 'build', { project: 'empty', setup: (directory) => write(directory, 'speckeeper.config.yaml', 'projectName: none\n') }),
    one('no config file', 'build', { project: 'empty' }),
  ],
  lint: [
    one('text', 'lint'),
    one('--strict', 'lint --strict'),
    one('--format json', 'lint --format json'),
    one('--format github', 'lint --format github'),
    one('--phase HLD', 'lint --phase HLD --format json'),
    one('--phase outside the enum', 'lint --phase XX'),
    one('--format outside the enum', 'lint --format xml'),
    one('--config of a file that does not exist', 'lint --config missing.ts'),
    one('no config file', 'lint', { project: 'empty' }),
  ],
  drift: [
    sequence('missing, then built, then edited and updated', 'app', [
      'drift',
      'drift --fail-on-drift',
      'build',
      'drift --fail-on-drift',
      {
        line: 'drift',
        before: (directory) => {
          write(directory, 'docs/requirements/REQ-001.md', '# Edited by hand\n');
          rmSync(join(directory, 'docs/requirements/REQ-002.md'));
        },
      },
      'drift --format json',
      'drift --format diff',
      'drift --update --fail-on-drift',
      'drift --format json',
    ]),
    one('--format outside the enum', 'drift --format xml'),
    one('--config of a file that does not exist', 'drift --config missing.ts'),
  ],
  check: [
    one('all sources', 'check'),
    one('--verbose', 'check --verbose'),
    one('--strict', 'check --strict'),
    one('openapi', 'check openapi'),
    one('ddl', 'check ddl'),
    one('annotation', 'check annotation'),
    one('a type no source has', 'check nope'),
    one('--coverage', 'check --coverage'),
    one('--format json --coverage', 'check --format json --coverage'),
    one('--format outside the enum', 'check --format xml'),
    one('--config of a file that does not exist', 'check --config missing.ts'),
    sequence('requirements of ssot.config.yaml', 'app', ['check', 'check --coverage'], ssotRequirements),
  ],
  new: [
    sequence('dry run, then create, then the file exists', 'app', ['new requirement --dry-run', 'new requirement --name Audit', 'new requirement']),
    one('--output', 'new usecase --name Audit --output design'),
    one('--output of a directory that does not exist', 'new usecase --output missing'),
    one('a type no model has', 'new nope'),
    one('no type', 'new'),
  ],
  impact: [
    one('text', 'impact REQ-001'),
    one('--format json', 'impact REQ-001 --format json'),
    one('--format mermaid', 'impact REQ-001 --format mermaid'),
    one('--direction upstream --depth 1', 'impact REQ-001 --direction upstream --depth 1'),
    one('--direction downstream', 'impact REQ-001 --direction downstream'),
    one('nothing impacted', 'impact TBL-001'),
    one('unknown ID', 'impact NOPE-1'),
    one('no ID', 'impact'),
    one('--depth below the minimum', 'impact REQ-001 --depth 0'),
    one('--depth that is not an integer', 'impact REQ-001 --depth abc'),
    one('--direction outside the enum', 'impact REQ-001 --direction sideways'),
    one('--format outside the enum', 'impact REQ-001 --format xml'),
    one('--config of a file that does not exist', 'impact REQ-001 --config missing.ts'),
    sequence('requirements of ssot.config.yaml', 'app', ['impact FR-101', 'impact FR-101 --format json'], ssotRequirements),
  ],
  insights: [
    one('json', 'insights'),
    sequence('--project-root', 'app', [{ line: 'insights --project-root ..', cwd: 'design' }]),
    one('a project without specs', 'insights', { project: 'empty' }),
    one('--format outside the enum', 'insights --format xml'),
    one('--config of a file that does not exist', 'insights --config missing.ts'),
    sequence('--config relative to --project-root', 'app', [
      { line: 'insights --project-root .. --config speckeeper.config.ts', cwd: 'design' },
      { line: 'insights --project-root .. --config missing.ts', cwd: 'design' },
    ]),
  ],
  scaffold: [
    one('--dry-run', 'scaffold --source flow.md --dry-run', { setup: (directory) => cpSync(join(fixtures, 'scaffold'), directory, { recursive: true }) }),
    one('--dry-run --format yaml', 'scaffold --source flow.md --dry-run --format yaml', { project: 'empty', setup: (directory) => cpSync(join(fixtures, 'scaffold'), directory, { recursive: true }) }),
    sequence('write, write again, --force', 'empty', ['scaffold --source flow.md', 'scaffold --source flow.md', 'scaffold --source flow.md --output design --force'], (directory) =>
      cpSync(join(fixtures, 'scaffold'), directory, { recursive: true }),
    ),
    one('--output --format yaml', 'scaffold --source flow.md --output out --format yaml', { project: 'empty', setup: (directory) => cpSync(join(fixtures, 'scaffold'), directory, { recursive: true }) }),
    ...['', ' --format yaml'].map((format) =>
      one(`artifact classes, levels and checker bindings${format}`, `scaffold --source branches.md --dry-run${format}`, { project: 'empty', setup: (directory) => cpSync(join(fixtures, 'scaffold'), directory, { recursive: true }) }),
    ),
    one('no --source', 'scaffold', { project: 'empty' }),
    one('--source of a file that does not exist', 'scaffold --source missing.md', { project: 'empty' }),
    one('a file without a flowchart', 'scaffold --source no-flowchart.md', { project: 'empty', setup: (directory) => cpSync(join(fixtures, 'scaffold'), directory, { recursive: true }) }),
    one('a flowchart without the class', 'scaffold --source no-class.md', { project: 'empty', setup: (directory) => cpSync(join(fixtures, 'scaffold'), directory, { recursive: true }) }),
    one('--format outside the enum', 'scaffold --source flow.md --format xml', { project: 'empty' }),
  ],
  convert: [
    sequence('dry run, write, the output exists, --output', 'app', [
      'convert design/usecases.ts --dry-run',
      'convert design/usecases.ts',
      'convert design/usecases.ts',
      'convert design/usecases.ts --output specs.yaml',
    ]),
    one('a file that does not exist', 'convert missing.ts'),
    one('a file that is not TypeScript', 'convert api/orders.yaml'),
    one('a module without specs', 'convert src/orders.ts'),
    one('a module that throws', 'convert broken.ts', { setup: (directory) => write(directory, 'broken.ts', "throw new Error('broken module');\n") }),
    one('no file', 'convert'),
  ],
  'audit-requirements': llmCases('audit-requirements'),
  'propose-trace-links': llmCases('propose-trace-links'),
  'propose-acceptance-criteria': [
    ...llmCases('propose-acceptance-criteria'),
    one('spec IDs', 'propose-acceptance-criteria REQ-001 UC-001 --show-prompt'),
    one('unknown spec ID', 'propose-acceptance-criteria NOPE-1 --show-prompt'),
  ],
  'explain-impact': [
    one('--show-prompt', 'explain-impact --show-prompt', { project: 'empty', stdin: impactInput }),
    one('mock adapter', 'explain-impact --adapter mock', { project: 'empty', stdin: impactInput }),
    one('mock adapter, text report to a file', 'explain-impact --adapter mock --report-format text --output report.txt', { project: 'empty', stdin: impactInput }),
    one('no input', 'explain-impact', { project: 'empty' }),
    one('input that is not JSON', 'explain-impact --show-prompt', { project: 'empty', stdin: 'not json\n' }),
    one('--adapter outside the enum', 'explain-impact --adapter other', { project: 'empty', stdin: impactInput }),
    one('--fail-on outside the enum', 'explain-impact --fail-on other', { project: 'empty', stdin: impactInput }),
    one('--report-format outside the enum', 'explain-impact --report-format other', { project: 'empty', stdin: impactInput }),
    one('without @aaac/runtime', 'explain-impact --adapter mock', { project: 'empty', stdin: impactInput, bin: () => bundleWithoutRuntime(base) }),
  ],
  review: [
    one('--dry-run', 'review --dry-run'),
    one('--dry-run --format json --max-targets 1', 'review --dry-run --format json --max-targets 1'),
    one('--show-packet of one target', 'review --show-packet --check req-clear --target REQ-001'),
    one('--show-prompt', 'review --show-prompt'),
    one('mock adapter', 'review --adapter mock --concurrency 1 --force --max-targets 1 --model m'),
    one('no credentials', 'review'),
    one('--require-judge without credentials', 'review --require-judge'),
    one('an API key that is not allowed', 'review', {
      env: { ANTHROPIC_API_KEY: 'not-a-key' },
      setup: (directory) => replace(directory, 'speckeeper.config.ts', 'gate:', 'allowApiKey: false,\n    gate:'),
    }),
    one('--allow-api-key --dry-run', 'review --allow-api-key --dry-run'),
    one('unknown check', 'review --check nope --dry-run'),
    one('unknown target', 'review --target nope --dry-run'),
    one('--concurrency below the minimum', 'review --concurrency 0'),
    one('--max-targets that is not an integer', 'review --max-targets x'),
    one('--adapter outside the enum', 'review --adapter other'),
    one('--format outside the enum', 'review --format xml'),
    one('--config of a file that does not exist', 'review --config missing.ts'),
    one('no review check declared', 'review', { project: 'empty' }),
  ],
  'review.ingest': [
    sequence('emit, ingest, rebaseline after a change, prune', 'app', [
      'review --emit packets',
      { line: 'review ingest packets', before: answerPackets },
      'review --dry-run',
      'lint --format json',
      {
        line: 'review --dry-run',
        before: (directory) => replace(directory, 'design/index.ts', 'description: `Description of ${id}`', 'description: `Changed description of ${id}`'),
      },
      'review ingest packets',
      'review rebaseline --reason wording --dry-run',
      'review rebaseline --reason wording --check req-clear --target REQ-001',
      'review --dry-run --format json',
      { line: 'review --prune --dry-run', before: (directory) => replace(directory, 'speckeeper.config.ts', "{ id: 'REQ-002', specIds: ['REQ-002'] },", '') },
      'review --prune',
    ]),
    one('a directory that does not exist', 'review ingest missing'),
    one('no directory', 'review ingest'),
    one('--config of a file that does not exist', 'review ingest packets --config missing.ts'),
  ],
  'review.rebaseline': [
    one('no --reason', 'review rebaseline'),
    one('no record', 'review rebaseline --reason wording'),
    one('unknown check', 'review rebaseline --reason wording --check nope'),
    one('--config of a file that does not exist', 'review rebaseline --reason wording --config missing.ts'),
  ],
  agents: [
    one('yaml', 'agents', { project: 'empty' }),
    one('--format json', 'agents --format json', { project: 'empty' }),
    one('another format', 'agents -F xml', { project: 'empty' }),
  ],
  'ssot.resolve': [
    one('--contract', 'ssot resolve --contract baseline.item', { project: 'ssot' }),
    one('--instance', 'ssot resolve --instance instances/items.yaml', { project: 'ssot' }),
    one('unknown Contract', 'ssot resolve --contract baseline.nope', { project: 'ssot' }),
    one('neither --contract nor --instance', 'ssot resolve', { project: 'ssot' }),
    one('both --contract and --instance', 'ssot resolve --contract baseline.item --instance instances/items.yaml', { project: 'ssot' }),
  ],
  'ssot.validate': [
    one('valid', 'ssot validate', { project: 'ssot' }),
    one('violations', 'ssot validate', { project: 'ssot', setup: (directory) => write(directory, 'instances/items.yaml', 'id: ITEM-1\ntitle: ""\ndependsOn: [ITEM-9]\n') }),
    one('--strict --contract', 'ssot validate --strict --contract baseline.item', { project: 'ssot' }),
    one('unknown Contract', 'ssot validate --contract baseline.nope', { project: 'ssot' }),
    one('--root of a directory that does not exist', 'ssot validate --root missing', { project: 'ssot' }),
    one('a config of the wrong form', 'ssot validate', { project: 'ssot', setup: (directory) => write(directory, 'ssot.config.yaml', 'contracts: 5\n') }),
  ],
  'ssot.generate': [
    sequence('generate, check, a changed file, content, one renderer', 'ssot', [
      'ssot generate',
      'ssot generate --check',
      { line: 'ssot generate --check', before: (directory) => write(directory, 'generated/list.md', 'edited\n') },
      'ssot generate --content',
      'ssot generate --renderer list',
      'ssot generate --renderer nope',
    ]),
  ],
  'ssot.impact': [
    one('--target', 'ssot impact --target baseline.item:ITEM-1', { project: 'ssot' }),
    one('--relation --file', 'ssot impact --target baseline.item:ITEM-1 --relation dependsOn --file instances/items.yaml[0]', { project: 'ssot' }),
    one('unknown relation', 'ssot impact --target baseline.item:ITEM-1 --relation nope', { project: 'ssot' }),
    one('unknown target', 'ssot impact --target baseline.item:ITEM-9', { project: 'ssot' }),
    one('no --target', 'ssot impact', { project: 'ssot' }),
  ],
};
for (const [id, command] of commands) {
  cases[id] = [...declaredCases(id, (command.arguments ?? []).filter((argument) => argument.required).length), ...(cases[id] ?? [])];
}

/** Outputs and files longer than these are recorded as digests */
const OUTPUT_LIMIT = 16_384;
const FILE_LIMIT = 4_096;

let count = 0;
async function run(test: Case): Promise<unknown[]> {
  const root = join(base, String(++count));
  const project = join(root, 'project');
  mkdirSync(project, { recursive: true });
  if (test.project !== 'empty') cpSync(join(fixtures, test.project), project, { recursive: true });
  if (test.project === 'app') linkPackages(project);
  test.setup?.(project);
  const paths: [string, string][] = [[project, '<PROJECT>'], [base, '<TMP>']];
  const results: unknown[] = [];
  const bin = test.bin?.();
  for (const step of test.steps) {
    step.before?.(project);
    const before = tree(project);
    const result = await runCli(step.args, {
      base,
      cwd: join(project, step.cwd ?? '.'),
      ...(step.stdin === undefined ? {} : { stdin: step.stdin }),
      ...(step.env ? { env: step.env } : {}),
      ...(bin ? { bin } : {}),
    });
    const after = tree(project);
    const files: Record<string, string[] | string> = {};
    for (const [path, content] of after) if (before.get(path) !== content) files[path] = recorded(normalize(content, paths), FILE_LIMIT);
    for (const path of before.keys()) if (!after.has(path)) files[path] = 'deleted';
    results.push({
      run: step.args.join(' '),
      exit: result.exit,
      stdout: recorded(withoutStack(normalize(result.stdout, paths)), OUTPUT_LIMIT),
      stderr: recorded(withoutStack(normalize(result.stderr, paths)), OUTPUT_LIMIT),
      ...(Object.keys(files).length > 0 ? { files } : {}),
    });
  }
  return results;
}

beforeAll(() => {
  base = temporaryBase();
});
afterAll(() => {
  rmSync(base, { recursive: true, force: true });
});

// @verifies TESTABILITY-015-02
it('every command of cli-contract.yaml has cases, and every record file belongs to a command', () => {
  expect(commands.filter(([id]) => !(id in cases))).toEqual([]);
  if (!updating) expect(readdirSync(records).sort()).toEqual(Object.keys(cases).map((id) => `${id}.json`).sort());
});

for (const [group, tests] of Object.entries(cases)) {
  describe.concurrent(`baseline: ${group}`, { timeout: 120_000 }, () => {
    const record = recordFile(join(records, `${group}.json`));
    const names = tests.map((test) => test.name);
    afterAll(() => record.write(names));
    for (const test of tests) {
      it(test.name, async ({ expect }) => {
        const actual = await run(test);
        expect(actual).toEqual(record.expected(test.name, actual));
      });
    }
    it('has no record without a case', ({ expect }) => {
      if (!updating) expect(record.names().filter((name) => !names.includes(name))).toEqual([]);
    });
  });
}
