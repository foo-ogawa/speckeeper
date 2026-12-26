/**
 * CHECK-605, PORTABILITY-002, PORTABILITY-003, COMPATIBILITY-008, TESTABILITY-015, TESTABILITY-018, SCOPE-005: repository-level facts the
 * requirements state — the retired checker locations, the runtimes and operating
 * systems the suites run on, the TypeScript compilation settings, the rules of eslint, and the wiring
 * that keeps the existing test suites running.
 *
 * The paths, versions and thresholds come from the requirement text, the artifact
 * contracts and the tool configuration, never from a copy kept in this file.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ESLint } from 'eslint';
import { parse as parseYaml } from 'yaml';
import {
  acceptanceCriterion,
  artifactFiles,
  parenthesisedLists,
  repoFiles,
  repoRoot,
  designItem,
  instancesOf,
} from './design-data.ts';

/** Directory name the retired checker architecture used. */
const RETIRED_CHECKER_DIR = '_checkers';

/** Test files follow the `*.test.ts` naming convention vitest collects. */
const TEST_FILE_SUFFIX = '.test.ts';

interface VitestSuiteConfig {
  test: { include: string[]; exclude?: string[] };
}

function packageJson(): { scripts: Record<string, string>; engines: { node: string }; peerDependencies: Record<string, string>; peerDependenciesMeta: Record<string, { optional?: boolean }> } {
  return JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf-8'));
}

function collected(config: VitestSuiteConfig): string[] {
  return repoFiles(config.test.include, config.test.exclude ?? []);
}

// @verifies CHECK-605-04, CHECK-605-05
describe('CHECK-605: the separate checker locations are gone', () => {
  it('CHECK-605-04 no speckeeper source file references the retired checker directory', () => {
    // The source file set is the one artifact-contracts.yaml declares as source code.
    const files = artifactFiles('speckeeper-source-code');
    expect(files.length).toBeGreaterThan(0);

    const offenders = files.filter((file) =>
      readFileSync(join(repoRoot, file), 'utf-8').includes(RETIRED_CHECKER_DIR),
    );

    expect(offenders).toEqual([]);
  });

  it('CHECK-605-05 the checker template directory is removed and the core DSL holds the logic', () => {
    // The requirement names both paths: the removed one and where the logic moved.
    const [[removed], [moved]] = parenthesisedLists(acceptanceCriterion('CHECK-605-05').description);

    expect(existsSync(join(repoRoot, removed)), removed).toBe(false);
    expect(existsSync(join(repoRoot, moved)), moved).toBe(true);
  });
});

// @verifies COMPATIBILITY-008-01, COMPATIBILITY-008-02, NFR-003-03
describe('COMPATIBILITY-008: TypeScript compatibility', () => {
  it('COMPATIBILITY-008-01 the project compiles on the required TypeScript version', { timeout: 300_000 }, () => {
    const versionMatch = designItem('COMPATIBILITY-008').statement.match(/TypeScript (\d+)(?:\.(\d+))?/);
    if (!versionMatch) {
      throw new Error(`No TypeScript version in: ${designItem('COMPATIBILITY-008').statement}`);
    }
    const [requiredMajor, requiredMinor] = [Number(versionMatch[1]), Number(versionMatch[2] ?? 0)];

    const compilerPackage = join(repoRoot, 'node_modules', 'typescript');
    const installed: string = JSON.parse(
      readFileSync(join(compilerPackage, 'package.json'), 'utf-8'),
    ).version;
    const [major, minor] = installed.split('.').map(Number);

    expect(
      major > requiredMajor || (major === requiredMajor && minor >= requiredMinor),
      `installed TypeScript ${installed} is older than ${requiredMajor}.${requiredMinor}`,
    ).toBe(true);

    const run = spawnSync(
      process.execPath,
      [join(compilerPackage, 'bin', 'tsc'), '--noEmit', '--project', join(repoRoot, 'tsconfig.json')],
      { cwd: repoRoot, encoding: 'utf-8' },
    );

    expect(run.status, `${run.stdout ?? ''}\n${run.stderr ?? ''}`).toBe(0);
  });

  it('COMPATIBILITY-008-02 the compilation the check runs is a strict-mode compilation', () => {
    const compilerOptions: Record<string, unknown> = JSON.parse(
      readFileSync(join(repoRoot, 'tsconfig.json'), 'utf-8'),
    ).compilerOptions;

    expect(compilerOptions.strict).toBe(true);

    // No member of the strict family may be switched back off.
    const relaxed = Object.entries(compilerOptions).filter(
      ([option, value]) =>
        (option.startsWith('strict') || option.startsWith('noImplicit')) && value === false,
    );
    expect(relaxed).toEqual([]);
  });

  it('COMPATIBILITY-008-01 the README and the design state the same version of TypeScript, and the peer range fails the install of no version', () => {
    const stated = /^- TypeScript >= (\d+\.\d+) /m.exec(readFileSync(join(repoRoot, 'README.md'), 'utf-8'));
    expect(stated, 'the README states no version of TypeScript').not.toBeNull();
    expect(designItem('COMPATIBILITY-008').statement).toContain(`TypeScript ${stated![1]}+`);

    // npm fails the install of a project whose typescript is outside the range of an optional peer (ERESOLVE), also when speckeeper does not load it.
    // The fragments of TypeScript tell by the compiler API whether they can be read (loadTypeScript).
    const { peerDependencies, peerDependenciesMeta } = packageJson();
    expect(peerDependencies['typescript']).toBe('*');
    expect(peerDependenciesMeta['typescript']).toEqual({ optional: true });
  });
});

// @verifies TESTABILITY-015-01, NFR-004-01
describe('TESTABILITY-015: the existing tests keep running', () => {
  it('TESTABILITY-015-01 every test file on disk is collected by exactly one configured suite', async () => {
    const unitSuite = (await import('../../vitest.config.ts')).default as VitestSuiteConfig;
    const bundleSuite = (await import('../../vitest.bundle.config.ts')).default as VitestSuiteConfig;

    // The candidate set is the declared test-suite artifact, not a pattern of our own.
    const onDisk = artifactFiles('test-suite').filter((file) => file.endsWith(TEST_FILE_SUFFIX));
    expect(onDisk.length).toBeGreaterThan(0);

    const suites = [collected(unitSuite), collected(bundleSuite)];
    for (const file of onDisk) {
      const claiming = suites.filter((files) => files.includes(file)).length;
      expect(claiming, `${file} is collected by ${claiming} suite(s)`).toBe(1);
    }
  });

  it('TESTABILITY-015-01 CI runs both configured suites', () => {
    const workflow = parseYaml(
      readFileSync(join(repoRoot, '.github', 'workflows', 'ci.yml'), 'utf-8'),
    ) as { jobs: Record<string, { steps: Array<{ run?: string }> }> };

    const commands = Object.values(workflow.jobs)
      .flatMap((job) => job.steps)
      .map((step) => step.run ?? '')
      .join('\n');

    const scripts = packageJson().scripts;
    for (const script of ['test:ci', 'test:bundle']) {
      expect(scripts[script], script).toContain('vitest');
      expect(commands, script).toContain(`npm run ${script}`);
    }
  });
});

// @verifies PORTABILITY-002-01, PORTABILITY-002-02, PORTABILITY-003-01, PORTABILITY-003-02, NFR-003-02, NFR-012-01
describe('PORTABILITY-002, PORTABILITY-003: the suites run on every supported runtime and system', () => {
  interface MatrixJob {
    'runs-on'?: string;
    strategy?: { matrix?: { os?: string[]; 'node-version'?: Array<number | string> } };
    steps?: Array<{ run?: string }>;
  }

  /** The job whose strategy declares the platform matrix. */
  function matrixJob(): MatrixJob {
    const workflow = parseYaml(
      readFileSync(join(repoRoot, '.github', 'workflows', 'ci.yml'), 'utf-8'),
    ) as { jobs: Record<string, MatrixJob> };

    const jobs = Object.values(workflow.jobs).filter((job) => job.strategy?.matrix);
    expect(jobs, 'ci.yml declares no platform matrix').toHaveLength(1);
    return jobs[0];
  }

  it('PORTABILITY-002 covers each declared Node.js line, and each one satisfies engines', () => {
    const declared = designItem('PORTABILITY-002').acceptanceCriteria!.map((ac) => {
      const match = /Node\.js (\d+)/.exec(ac.description);
      expect(match, `${ac.id} names no Node.js version: ${ac.description}`).not.toBeNull();
      return Number(match![1]);
    });
    expect(declared.length).toBeGreaterThan(0);

    const matrix = matrixJob().strategy!.matrix!['node-version']!.map(Number);
    for (const version of declared) {
      expect(matrix, `Node ${version} is declared but not in the matrix`).toContain(version);
    }

    // A line the package excludes cannot be one it is verified on.
    const floor = Number(/>=\s*(\d+)/.exec(packageJson().engines.node)![1]);
    for (const version of declared) {
      expect(version, `Node ${version} is below the engines floor`).toBeGreaterThanOrEqual(floor);
    }
  });

  it('PORTABILITY-002 the README states the Node.js version that engines requires (Compatibility and badge)', () => {
    const floor = /^>=\s*(\d+\.\d+\.\d+)$/.exec(packageJson().engines.node);
    expect(floor, `engines.node is not >=<version>: ${packageJson().engines.node}`).not.toBeNull();
    const readme = readFileSync(join(repoRoot, 'README.md'), 'utf-8');
    const compatibility = /^## Compatibility\n\n- Node\.js >= (\S+)/m.exec(readme);
    const badge = /badge\/node-%3E%3D(\d+\.\d+\.\d+)-/.exec(readme);
    expect([compatibility?.[1], badge?.[1]]).toEqual([floor![1], floor![1]]);
  });

  it('PORTABILITY-003 covers each declared operating system', () => {
    const runners = matrixJob().strategy!.matrix!.os!;

    for (const ac of designItem('PORTABILITY-003').acceptanceCriteria!) {
      if (ac.verificationMethod !== 'test') continue;

      // "Verified on Linux (Ubuntu)" / "Verified on macOS" / "Verified on Windows (PowerShell)"
      const named = ac.description
        .toLowerCase()
        .split(/[^a-z]+/)
        .filter((word) => word.length > 2);

      const matched = runners.filter((runner) =>
        named.some((word) => word.length > 2 && runner.toLowerCase().startsWith(word)),
      );
      expect(matched, `${ac.id} has no runner in the matrix: ${ac.description}`).not.toEqual([]);
    }
  });

  it('PORTABILITY-002, PORTABILITY-003 run the suites inside the matrix rather than beside it', () => {
    const commands = (matrixJob().steps ?? []).map((step) => step.run ?? '').join('\n');

    expect(commands).toContain('npm run test:ci');
    expect(commands).toContain('npm run test:bundle');
  });
});

// @verifies TESTABILITY-018, NFR-004-01
describe('TESTABILITY-018: the sources are checked by the rules of eslint', { timeout: 60_000 }, () => {
  const eslint = new ESLint({ cwd: repoRoot });
  /** Breaks one recommended rule of eslint (no-debugger) and one of typescript-eslint (no-unused-vars) */
  const source = 'const unused = 1;\ndebugger;\n';

  it.each(['src/core/new-file.ts', 'test/core/new-file.test.ts', 'vitest.config.ts', 'eslint.config.js'])('checks %s by the recommended rules', async (filePath) => {
    const [result] = await eslint.lintText(source, { filePath: join(repoRoot, filePath) });

    expect(result!.messages.map((message) => message.ruleId).sort()).toEqual(['@typescript-eslint/no-unused-vars', 'no-debugger']);
  });

  it.each(['src/generated/program.ts', 'src/ssot/generated/new-file.ts', 'src/scaffold/generated/new-file.ts', 'dist/index.js', 'scripts/new-file.mjs'])('leaves %s out', async (filePath) => {
    expect(await eslint.isPathIgnored(join(repoRoot, filePath))).toBe(true);
  });

  it('is what npm run lint runs', () => {
    expect(packageJson().scripts['lint']).toBe('eslint');
  });
});

// @verifies SCOPE-005-01
describe('SCOPE-005: the level of the verification is no claim of a standard', () => {
  it('SCOPE-005 names the standard and the tool of NFR-001 in no message, no command and no page of the user', () => {
    const requirement = instancesOf<{ id: string; name: string }>('nonfunctional-requirement').find(({ id }) => id === 'NFR-001')!;
    const names = requirement.name.match(/[A-Z][A-Z0-9-]{3,}/g);
    expect(names).toEqual(['DO-178C', 'LOBSTER']);

    // What the user of the package reads or runs: the sources with their messages, what init and scaffold write, the Contracts, the commands and their pages
    const files = repoFiles(['src/**', 'templates/**', 'renderers/**', 'contracts/**', 'dsl/**', 'ssot/standard/**', 'cli-contract.yaml', 'README.md', 'docs/cli-reference.md'], []);
    expect(files).toEqual(expect.arrayContaining(['README.md', 'cli-contract.yaml', 'docs/cli-reference.md', 'src/core/ssot-specs.ts']));

    const naming = files.filter((file) => names!.some((name) => readFileSync(join(repoRoot, file), 'utf-8').toUpperCase().includes(name)));
    expect(naming).toEqual([]);
  });
});
