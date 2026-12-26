/**
 * The examples of the README (test/docs/readme/), which the README takes from their files with the embed `test_example`.
 *
 * Test design:
 *  - Question: does each example of the README work as the README says, with the package as it is built? Source: the requirement that the
 *    README is written from the SSOT, and that its examples are regions of files that a test runs. Method: each example project is copied to
 *    a temporary folder in which `speckeeper` is this package, and the commands of the README (the regions of `commands.sh`, the steps of the
 *    workflows) run there with the built CLI. Criterion: the exit codes, the outputs that the README shows line by line, and for the
 *    annotations and the checks a negative control (the same project with one mistake fails, naming the file and the line).
 *  - Question: can a project add what speckeeper does not have, a diagram of its design and the comparison with a CloudFormation template, without a
 *    change of speckeeper? Source: the documents say so. Method: an exporter with the template of a diagram, and a custom scanner with
 *    `lookupKeys`, in example projects. Criterion: the text of the diagram, also after a design element is added; the check with `--strict` passes for
 *    a template with short forms (`!Ref`, `!Sub`, `!GetAtt`) and fails when a resource is missing or has another name.
 *  - Question: do the TypeScript examples pass the type check against the published types? Method: `tsc` on the projects. Criterion: no error.
 *  - Question: is the whole text of the README written by embedoc? Source: the requirement FR-027. Method: the README as the check of `ssot.docs` reads
 *    it (`readEmbeds`). Criterion: no line outside the marker blocks but the headings. Negative control: a paragraph written by hand is reported.
 *  - Question: is every text of the repository in English, are the links to GitHub those of the listed public repositories, and is no path of a
 *    person's computer left in a file? Source: the design item DOCS-15. Method: the files that git tracks (`trackedFiles`), a binary file and the
 *    lockfiles aside, are searched for Japanese characters and full-width signs and for home folders; the documents and the SSOT for links.
 *    Criterion: none but in the files of the list, each with its reason; a file of the list that needs it no more, and a repository that nothing
 *    links to, fail too. Negative control: a text with each of them is reported with its line.
 */
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createMarkdownHelper } from 'embedoc';
import { afterAll, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { readEmbeds } from '../../src/core/docs-check.ts';
import { trackedFiles } from '../../src/core/ssot-inventory.ts';
import { testExample } from '../../src/embedoc/index.ts';

const repoRoot = join(import.meta.dirname, '..', '..');
const examples = join(import.meta.dirname, 'readme');
const folders: string[] = [];

afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

/** A folder in which the package `speckeeper` and the tools of the examples are installed, and `npx` runs them without the registry */
function emptyProject(): string {
  const folder = mkdtempSync(join(tmpdir(), 'speckeeper-readme-'));
  folders.push(folder);
  mkdirSync(join(folder, 'node_modules', '.bin'), { recursive: true });
  // ssot-contracts reads Contracts below the root only, so the folder of the package and its Contracts are not links
  mkdirSync(join(folder, 'node_modules', 'speckeeper'), { recursive: true });
  for (const name of ['package.json', 'dist']) symlinkSync(join(repoRoot, name), join(folder, 'node_modules', 'speckeeper', name));
  cpSync(join(repoRoot, 'ssot', 'standard'), join(folder, 'node_modules', 'speckeeper', 'ssot', 'standard'), { recursive: true });
  for (const name of ['zod', 'yaml', 'vitest', 'typescript', 'embedoc', '@types']) symlinkSync(join(repoRoot, 'node_modules', name), join(folder, 'node_modules', name));
  const npx = join(folder, 'node_modules', '.bin', 'npx');
  writeFileSync(npx, `#!/bin/sh\ntool=$1; shift\n[ "$tool" = speckeeper ] && exec node "${repoRoot}/dist/speckeeper.bundle.mjs" "$@"\nexec "${repoRoot}/node_modules/.bin/$tool" "$@"\n`);
  chmodSync(npx, 0o755);
  writeFileSync(join(folder, 'package.json'), '{ "type": "module" }\n');
  return folder;
}

/** Copies the example `name`; a test of an example is `*.test-source.ts` here, so that the test run of this repository does not take it */
function addExample(folder: string, name: string): string {
  cpSync(join(examples, name), folder, { recursive: true });
  for (const file of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
    if (file.endsWith('.test-source.ts')) renameSync(join(folder, file), join(folder, file.replace('.test-source.ts', '.test.ts')));
  }
  return folder;
}

const example = (name: string): string => addExample(emptyProject(), name);

function run(folder: string, script: string): { status: number | null; output: string } {
  const { status, stdout, stderr } = spawnSync('bash', ['-ec', `exec 2>&1\n${script}`], {
    cwd: folder,
    encoding: 'utf8',
    // CI: no logged-in LLM is looked for; no key is set, so nothing is judged
    env: { PATH: `${join(folder, 'node_modules', '.bin')}:${process.env['PATH']}`, HOME: folder, CI: 'true', NO_COLOR: '1' },
  });
  return { status, output: stdout + stderr };
}

/** Runs a script that has to succeed; a failure shows its output */
function succeeds(folder: string, script: string): void {
  const { status, output } = run(folder, script);
  expect(status, output).toBe(0);
}

/** The lines of a region as the README takes them, without a code block around them */
async function region(file: string, name: string): Promise<string> {
  const { content } = await testExample.render({
    params: { file: join(examples, file), region: name, fence: 'none' }, frontmatter: {}, datasources: {}, markdown: createMarkdownHelper(), filePath: 'README.md',
  });
  return content!;
}

/** A command that the README shows with its output: `$ <command>`, and the output from the next line that is not blank to the end of the code block */
async function shown(name: string): Promise<{ command: string; output: string }> {
  const [, command, output] = /^```bash\n\$ (.+)\n\n([\s\S]*)\n```$/.exec(await region('outputs.md', name))!;
  return { command: command!, output: output! };
}

const trimmed = (text: string): string => text.split('\n').map((line) => line.trimEnd()).join('\n').trim();

/** The project of the Quick Start after its steps: the scaffold, and the files that the README adds to it */
async function quickStart(): Promise<string> {
  const folder = emptyProject();
  cpSync(join(examples, 'quick-start', 'requirements.md'), join(folder, 'requirements.md'));
  succeeds(folder, await region('quick-start/commands.sh', 'scaffold'));
  for (const file of ['_models/requirement.ts', '_models/usecase.ts', '_models/term.ts', '_models/index.ts', 'requirement.ts', 'usecase.ts', 'term.ts', 'index.ts']) {
    expect(existsSync(join(folder, 'design', file)), file).toBe(true);
  }
  return addExample(folder, 'quick-start');
}

/** The commands of the steps of a workflow that `select` picks */
function steps(folder: string, file: string, select: RegExp): string {
  const workflow = parse(readFileSync(join(folder, file), 'utf-8')) as { jobs: Record<string, { steps: { run?: string }[] }> };
  return Object.values(workflow.jobs).flatMap((job) => job.steps.flatMap((step) => (select.test(step.run ?? '') ? [step.run!] : []))).join('\n');
}

// @verifies DOCS-7-01
describe('the Quick Start of the README', { timeout: 120_000 }, () => {
  it('scaffolds the models and validates the specs', async () => {
    const folder = await quickStart();

    const result = run(folder, await region('quick-start/commands.sh', 'validate'));

    expect(result.output).toContain('✓ No issues found');
    expect(result.output).toContain('Coverage:  100%');
    expect(result.output).toContain('UC-001 (usecase)');
    expect(result.status).toBe(0);
  });

  it.each(['lint', 'impact'])('prints the output of %s that the README shows', async (name) => {
    const { command, output } = await shown(name);

    expect(trimmed(run(await quickStart(), command).output)).toBe(trimmed(output));
  });

  it('passes the workflow of the README', async () => {
    const folder = addExample(await quickStart(), 'ci');

    succeeds(folder, `npx speckeeper build\n${steps(folder, 'design.yml', /speckeeper/)}`);
  });

  it('prints the prompt of an LLM command without calling the LLM', async () => {
    const result = run(await quickStart(), await region('quick-start/commands.sh', 'prompt'));

    expect(result.output).toContain('FR-001');
    expect(result.status).toBe(0);
  });
});

// @verifies DOCS-7-01
describe('the examples of the validation of the README', { timeout: 120_000 }, () => {
  it.each(['check', 'coverage'])('prints the output of %s that the README shows', async (name) => {
    const { command, output } = await shown(name);
    const config = name === 'coverage' ? ' --config coverage.config.ts' : '';

    const result = run(example('validation'), command + config);

    expect(trimmed(result.output)).toBe(trimmed(output));
    expect(result.status).toBe(0);
  });

  it('compares the columns and the operation that the mappers name (negative control: a shorter column and another method)', () => {
    const folder = example('validation');
    writeFileSync(join(folder, 'db/schema.sql'), readFileSync(join(folder, 'db/schema.sql'), 'utf-8').replace('VARCHAR(255)', 'VARCHAR(50)'));
    writeFileSync(join(folder, 'api/openapi.yaml'), readFileSync(join(folder, 'api/openapi.yaml'), 'utf-8').replace('get:', 'post:'));

    const { output } = run(folder, 'npx speckeeper check');

    expect(output).toMatch(/\[user\].*email.*VARCHAR\(50\)/);
    expect(output).toMatch(/\[user\].*[Mm]ethod mismatch/);
  });

  it('finds the specs with the custom scanner', () => {
    const { status, output } = run(example('validation'), 'npx speckeeper check --config custom-scanner.config.ts');

    expect(output).toContain('Spec ID "FR-001" not found');
    expect(output).not.toContain('Spec ID "user" not found');
    expect(status).toBe(0);
  });

  it('writes a diagram with the exporter that a project adds, and shows an added design element in it', async () => {
    const folder = example('diagram');
    const diagram = () => readFileSync(join(folder, 'docs/architecture.mmd'), 'utf-8');
    const [, drawn] = /^```mermaid\n([\s\S]*)```$/.exec(await region('outputs.md', 'diagram'))!;

    succeeds(folder, 'npx speckeeper lint\nnpx speckeeper build');
    expect(diagram()).toBe(drawn);

    const design = join(folder, 'component.ts');
    writeFileSync(design, readFileSync(design, 'utf-8').replace("description: 'Stores the orders' },", "description: 'Stores the orders', relations: [{ type: 'dependsOn', target: 'COMP-DB' }] },\n    { id: 'COMP-DB', name: 'Order database', description: 'Holds the orders' },"));
    expect(run(folder, 'npx speckeeper drift --fail-on-drift').status).toBe(1);
    succeeds(folder, 'npx speckeeper build\nnpx speckeeper drift --fail-on-drift');
    expect(diagram()).toContain('  COMP-DB["Order database"]\n');
    expect(diagram()).toContain('  COMP-API -->|dependsOn| COMP-DB\n');
  });

  it('compares the design with the resources of a CloudFormation template that has short forms, by the scanner that a project adds', () => {
    const folder = example('cloudformation');
    expect(readFileSync(join(folder, 'infra/template.yaml'), 'utf-8')).toMatch(/!Sub [\s\S]*!GetAtt [\s\S]*!Ref /);

    const { status, output } = run(folder, 'npx speckeeper check --strict');

    expect(output).toContain('All checks passed');
    // the parser says nothing of the short forms
    expect(output).not.toMatch(/warning:|unresolved tag/i);
    expect(status).toBe(0);
  });

  it.each([
    ['has no such resource', (template: string) => template.replace(/ {2}OrderWorker:\n(?: {4}.*\n)+/, '')],
    ['has the resource by another name', (template: string) => template.replace('  OrderWorker:', '  OrdersWorker:')],
  ])('fails with --strict when the CloudFormation template %s', (_, change) => {
    const folder = example('cloudformation');
    const file = join(folder, 'infra/template.yaml');
    const template = readFileSync(file, 'utf-8');
    writeFileSync(file, change(template));
    expect(readFileSync(file, 'utf-8')).not.toBe(template);

    const { status, output } = run(folder, 'npx speckeeper check --strict');

    expect(output).toContain('Spec ID "INFRA-002" not found');
    expect(output).not.toContain('Spec ID "INFRA-001" not found');
    expect(status).toBe(1);
  });

  it('lints a spec of the custom model by its rules', () => {
    const folder = example('runbook');
    writeFileSync(
      join(folder, 'speckeeper.config.ts'),
      `import { defineConfig, defineSpecs, mergeSpecs } from 'speckeeper';
import { RunbookModel } from './runbook';
const design = mergeSpecs(defineSpecs([RunbookModel.instance, [{ id: 'RB-001', name: 'Restart', description: '', severity: 'low', steps: [] }]]));
export default defineConfig({ models: design.models, specs: design.specs });
`,
    );

    const { status, output } = run(folder, 'npx speckeeper lint');

    expect(output).toContain('[RB-001] description must not be empty');
    expect(output).toContain('[RB-001] steps must have at least 1 item(s)');
    expect(status).toBe(1);
  });
});

// @verifies DOCS-7-01
describe('the example of the review of the README', { timeout: 120_000 }, () => {
  it('runs every command without credentials, judging nothing', async () => {
    const { status, output } = run(example('review'), await region('review/commands.sh', 'run'));

    expect(output).toContain('REQ-012');
    expect(output).toContain('review skipped');
    expect(output).toContain('Wrote 1 packet(s) to packets/');
    expect(output).toContain('Recorded 0 result(s)');
    expect(status).toBe(0);
  });
});

// @verifies DOCS-7-01, FR-005-01
describe('the examples of the SSOT of the README', { timeout: 120_000 }, () => {
  /** The project of the example, tracked by git, with its document built and the results of its tests */
  function ssotProject(): string {
    const folder = example('ssot');
    for (const file of ['misplaced.ts', 'requirements.config.yaml']) rmSync(join(folder, file));
    writeFileSync(join(folder, '.gitignore'), 'node_modules\nbuild\n');
    succeeds(folder, `npx embedoc build\ngit init -q\ngit add -A\n${steps(folder, '.github/workflows/check.yml', /vitest/)}`);
    return folder;
  }

  it('passes the check of the requirements with their annotations and test results, and traces the impact', () => {
    const folder = ssotProject();

    cpSync(join(examples, 'ssot/requirements.config.yaml'), join(folder, 'requirements.config.yaml'));
    // the annotation of the code names the design item that satisfies the requirement
    const check = run(folder, 'npx speckeeper check --config requirements.config.yaml');
    expect(check.output).toContain('Requirements: 1, implemented: 1, tested: 1');
    expect(check.status).toBe(0);
    expect(run(folder, 'npx speckeeper impact FR-001 --config requirements.config.yaml').output).toContain('FR-001 verifiedBy: test/orders.test.ts:7');

    const code = join(folder, 'src/orders.ts');
    writeFileSync(code, readFileSync(code, 'utf-8').replace('// @implements DS-1\n', ''));
    const unnamed = run(folder, 'npx speckeeper check --config requirements.config.yaml');
    expect(unnamed.output).toContain('[FR-001] REQUIREMENT-001 No implementation names the requirement');
    expect(unnamed.status).toBe(1);
  });

  it('passes the check of the fragments, the documents, the values and the coverage', () => {
    const folder = ssotProject();

    expect(readFileSync(join(folder, 'docs/guide.md'), 'utf-8')).toContain('Pass a list of the prices of the lines, and their sum is returned.');
    const { status, output } = run(folder, 'npx speckeeper check --strict');
    // --strict: no warning either
    expect(output).toContain('discrepancies: 0');
    expect(status).toBe(0);
  });

  it('fills the markers that the README shows', () => {
    const folder = ssotProject();
    const [, markers] = /<pre>\n([\s\S]*?)\n<\/pre>/.exec(readFileSync(join(repoRoot, 'README.md'), 'utf-8'))!;
    writeFileSync(join(folder, 'docs/example.md'), markers!.replaceAll('&lt;', '<').replaceAll('&gt;', '>'));

    succeeds(folder, 'npx embedoc build');

    const document = readFileSync(join(folder, 'docs/example.md'), 'utf-8');
    expect(document).toContain('Pass a list of the prices of the lines, and their sum is returned.');
    expect(document).toContain("describe('FR-001 the total of an order'");
  });

  it.each([
    ['JSDoc', 'doc', (source: string) => source],
    ['/* */', 'block', (source: string) => source.replace('/**', '/*')],
  ])('fails for the annotation in a %s comment, which the README names as the exception (negative control)', (_, style, write) => {
    const folder = ssotProject();
    writeFileSync(join(folder, 'src/orders.ts'), write(readFileSync(join(examples, 'ssot/misplaced.ts'), 'utf-8')));

    const { status, output } = run(folder, 'npx speckeeper check');

    expect(output).toContain(`@implements in a ${style} comment is not read: write it in a line comment (src/orders.ts:2)`);
    expect(status).toBe(1);
  });

  it('validates the Instances with the library', () => {
    const { status, output } = run(addExample(ssotProject(), 'library'), 'node validate.mjs');

    expect(output).toBe('valid: true\n');
    expect(status).toBe(0);
  });
});

// @verifies DOCS-7-01
describe('the example of the coverage of the README', { timeout: 120_000 }, () => {
  /** The project of the example, tracked by git, with the results of its tests and of its script */
  function coverageProject(change: (folder: string) => void = () => {}): string {
    const folder = example('ssot-coverage');
    rmSync(join(folder, 'relaxed.config.yaml'));
    writeFileSync(join(folder, '.gitignore'), 'node_modules\nbuild\n');
    change(folder);
    succeeds(folder, 'git init -q\ngit add -A\nnpx vitest run --reporter=json --outputFile=build/vitest.json || true\nsh scripts/check-total.sh');
    return folder;
  }
  const replace = (folder: string, file: string, from: string, to: string): void => {
    const text = readFileSync(join(folder, file), 'utf-8');
    expect(text).toContain(from);
    writeFileSync(join(folder, file), text.replace(from, to));
  };

  it('prints the lines of the summary that the README shows', async () => {
    const { command, output: lines } = await shown('verification');

    const { status, output } = run(coverageProject(), command);

    for (const line of lines.split('\n')) expect(output).toContain(line.trim());
    expect(status).toBe(0);
  });

  it('counts the result of the script for its language only: a failure in Rust is none in Go', () => {
    const { status, output } = run(coverageProject((folder) => replace(folder, 'src/total.rs', 'fn total(', 'fn sum(')), 'npx speckeeper check');

    expect(output).toMatch(/The test "[^"]*" failed or was skipped in rust: it verifies [^(]*DS-1/);
    expect(output).not.toContain('not covered in go');
    expect(status).toBe(1);
  });

  it('fails the design item of the shared tests and of it.each when one of their results fails', () => {
    const { status, output } = run(coverageProject((folder) => replace(folder, 'src/total.ts', 'sum + price, 0', 'sum + price, 1')), 'npx speckeeper check');

    expect(output).toMatch(/The test "[^"]*" failed or was skipped: it verifies [^(]*DS-2/);
    expect(output).toMatch(/unmet: [^)]*FR-001-01/);
    expect(status).toBe(1);
  });

  it('counts a criterion without its record, without failing, and fails for evidence that names the item itself', () => {
    const evidence = 'evidence: [docs/inspection-color.md]';

    const without = run(coverageProject((folder) => replace(folder, 'ssot/design.yaml', evidence, 'evidence: []')), 'npx speckeeper check');
    expect(without.output).toContain('without a record 1 (DS-3)');
    expect(without.status).toBe(0);

    const itself = run(coverageProject((folder) => replace(folder, 'ssot/design.yaml', evidence, 'evidence: [DS-3]')), 'npx speckeeper check');
    expect(itself.output).toContain('The evidence "DS-3" is the item of the acceptance criterion itself');
    expect(itself.status).toBe(1);
  });

  it('fails a fragment that reaches no requirement, and only counts it with the setting and its reason', () => {
    const folder = coverageProject((project) => {
      writeFileSync(join(project, 'src/legacy.ts'), '// @implements DS-4\nexport const LEGACY = true;\n');
      writeFileSync(
        join(project, 'ssot/design.yaml'),
        `${readFileSync(join(project, 'ssot/design.yaml'), 'utf-8')}---\nid: DS-4\ntitle: Existing settings\nstatement: Reads the existing settings.\nderivedFrom: implementation\nappliesTo: { languages: [ts] }\n`,
      );
    });
    const relaxed = readFileSync(join(examples, 'ssot-coverage/relaxed.config.yaml'), 'utf-8');

    const failed = run(folder, 'npx speckeeper check');
    expect(failed.output).toContain('"LEGACY" reaches a design item that satisfies no requirement (derived from the implementation) (src/legacy.ts:2)');
    expect(failed.status).toBe(1);

    writeFileSync(join(folder, 'speckeeper.config.yaml'), relaxed);
    const counted = run(folder, 'npx speckeeper check');
    expect(counted.output).toMatch(/Reaching a requirement is not enforced \(fragments that reach none: 1\b.*\): The design items of the existing code are being linked to requirements \(until 2026-06\)/);
    expect(counted.status).toBe(0);

    // without a reason, and false alone
    writeFileSync(join(folder, 'speckeeper.config.yaml'), relaxed.replace(/^ {4}reason: .*\n/m, ''));
    expect(run(folder, 'npx speckeeper check').status).toBe(1);
    writeFileSync(join(folder, 'speckeeper.config.yaml'), relaxed.replace(/requireRequirementTrace:\n.*\n.*\n/, 'requireRequirementTrace: false\n'));
    const alone = run(folder, 'npx speckeeper check');
    expect(alone.output).toContain("{ enforce: false, reason: '<why>' }");
    expect(alone.status).toBe(1);
  });
});

// @verifies DOCS-7-01
it('the TypeScript examples of the README pass the type check', { timeout: 120_000 }, async () => {
  const folder = emptyProject();
  cpSync(await quickStart(), join(folder, 'quick-start'), { recursive: true, filter: (path) => !path.endsWith('node_modules') });
  for (const name of ['validation', 'runbook', 'diagram', 'cloudformation', 'review', 'ssot', 'ssot-coverage']) addExample(join(folder, name), name);
  writeFileSync(
    join(folder, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', strict: true, noEmit: true, skipLibCheck: true, types: ['node'] }, include: ['**/*.ts'] }),
  );

  expect(run(folder, 'npx tsc --noEmit -p .')).toEqual({ status: 0, output: '' });
});

// @verifies FR-027
describe('the text of the README', () => {
  const readme = readFileSync(join(repoRoot, 'README.md'), 'utf-8');

  it('is written by the embeds of embedoc, but for the headings', () => {
    const { blocks, outside } = readEmbeds(readme);
    expect(blocks.length).toBeGreaterThan(100);
    expect(outside).toEqual([]);
  });

  it('negative control: a paragraph written by hand is reported with its line', () => {
    const { outside } = readEmbeds(readme.replace('\n## Installation\n', '\n## Installation\n\nInstall it.\n'));
    expect(outside).toEqual([{ line: readme.slice(0, readme.indexOf('\n## Installation\n')).split('\n').length + 3, text: 'Install it.' }]);
  });
});

// @verifies DOCS-15-01, NFR-013-01
describe('the texts of the repository', () => {
  /** The files that hold Japanese text, each with its reason */
  const JAPANESE_FILES: Record<string, string> = {
    'test/cli/review.test.ts': 'a character outside ASCII counts as one token',
    'test/core/dsl/test-verification.test.ts': 'an ID ends where Japanese text follows it without a space, and an ID can hold Japanese',
    'test/core/relation-candidates.test.ts': 'a term outside ASCII is found inside a text without a word boundary',
    'test/fixtures/cli-baseline/scaffold/branches.md': 'scaffold writes a label outside ASCII into the generated files',
    'test/scaffold/mermaid-parser.test.ts': 'scaffold reads a label outside ASCII',
    'src/generated/bc/cli-parser.ts': 'copied by the generator of cli-contracts, with its comments',
    'src/generated/bc/cli-program.ts': 'copied by the generator of cli-contracts, with its comments',
    'src/generated/program-runtime.ts': 'copied by the generator of cli-contracts, with its comments',
    'src/scaffold/generated/check-support.js': 'copied by the generator of ssot-contracts, with its comments',
    'src/ssot/generated/check-support.js': 'copied by the generator of ssot-contracts, with its comments',
  };
  /** The public repositories that the documents link to */
  const LINKED_REPOSITORIES = ['colinhacks/zod', 'foo-ogawa/speckeeper'];

  /** Kanji, kana, and the full-width punctuation and signs */
  const JAPANESE = /[\p{Script=Han}\u3000-\u30FF\uFF00-\uFFEF]/u;
  const HOME_FOLDER = /\/(?:Users|home)\/[\w.-]/;

  const linesWith = (text: string, pattern: RegExp): string[] => text.split('\n').flatMap((line, i) => (pattern.test(line) ? [`${i + 1}: ${line.trim().slice(0, 120)}`] : []));
  const repositoriesIn = (line: string): string[] => [...line.matchAll(/github\.com[/:]([\w.-]*[\w-](?:\/[\w.-]*[\w-])?)/gi)].map(([, name]) => name!.replace(/\.git$/, ''));

  /** The texts of the files that git tracks, by their paths */
  function texts(): Map<string, string> {
    const tracked = trackedFiles(repoRoot);
    if (typeof tracked === 'string') throw new Error(tracked);
    const read = tracked.filter((path) => !path.endsWith('package-lock.json')).map((path): [string, string] => [path, readFileSync(join(repoRoot, path), 'utf-8')]);
    return new Map(read.filter(([, text]) => !text.includes('\0')));
  }

  it('are in English, but for the listed files, each of which still needs its exception', () => {
    const found = [...texts()].map(([path, text]): [string, string[]] => [path, linesWith(text, JAPANESE)]).filter(([, lines]) => lines.length > 0);
    const listed = Object.keys(JAPANESE_FILES);

    expect(found.filter(([path]) => !listed.includes(path)).flatMap(([path, lines]) => lines.map((line) => `${path}:${line}`))).toEqual([]);
    expect(listed.filter((path) => !found.some(([each]) => each === path)), 'files of the list without Japanese text: take them out').toEqual([]);
  });

  it('link on GitHub only to the listed public repositories, each of which is linked', () => {
    const documents = [...texts()].filter(([path]) => ['README.md', 'CHANGELOG.md'].includes(path) || /^(?:docs|ssot)\//.test(path));
    const links = documents.flatMap(([path, text]) => text.split('\n').flatMap((line, i) => repositoriesIn(line).map((repository) => ({ repository, place: `${path}:${i + 1}` }))));

    expect(links.filter(({ repository }) => !LINKED_REPOSITORIES.includes(repository))).toEqual([]);
    expect(LINKED_REPOSITORIES.filter((repository) => !links.some((link) => link.repository === repository)), 'repositories of the list without a link: take them out').toEqual([]);
  });

  it('name no home folder of a person', () => {
    expect([...texts()].flatMap(([path, text]) => linesWith(text, HOME_FOLDER).map((line) => `${path}:${line}`))).toEqual([]);
  });

  it('negative control: each of them is reported', () => {
    const home = ['', 'home', 'someone', 'project'].join('/');

    for (const character of ['\u3042', '\u30A2', '\u6F22', '\u3001', '\uFF08']) expect(linesWith(`English\n${character}`, JAPANESE)).toEqual([`2: ${character}`]);
    expect(linesWith('English: "quoted" text, it\u2019s \u2014 \u2192 \u00D7 \u2026', JAPANESE)).toEqual([]);
    expect(repositoriesIn('[a](https://github.com/example/one#readme), git@github.com:example/two.git and https://github.com/example/three.')).toEqual(['example/one', 'example/two', 'example/three']);
    expect(linesWith(`English\n${home}`, HOME_FOLDER)).toEqual([`2: ${home}`]);
  });
});
