/**
 * `speckeeper check` with the entries of `results` that tell what their results are of (`testedCommit` and `testedArtifact`).
 *
 * Test design:
 *  - Question 1: does a result count only when it is of the commit that is checked? Source: the plan of the verification of the tool: a result of
 *    another commit, one beside which no file tells the commit, and one in a working tree with changes that are not committed count as no result, and
 *    the check says why. Method: a git repository with one design item, its implementation, its test and a result that passed; the file beside the
 *    result names HEAD, the commit before it, nothing, or is not there; a change of a tracked file, a staged one and a new file. Criterion: no error
 *    with HEAD and a clean tree; else the one error of the entry with its reason, and the item without a passed result.
 *  - Question 2: the same for a result of an artifact, by its sha256, whatever the commit and the working tree are. Method: the artifact as it was
 *    tested, changed, and gone; the file beside the result as `sha256sum` writes it.
 *  - Question 3: is a failure of such an old result said, or passed over? Source: a result that does not count may not look like a success. The error of
 *    the entry fails the check, so the failures of another state of the sources, which may be repaired, are not listed. Method: an old report with a
 *    failed result that ties to the test, and one that ties to none. Criterion: the exit code 1 with the error of the entry, and neither of theirs.
 *  - Question 4: without the fields, is a result read as before, and do the result files and the files beside them never count as changes? Method: the
 *    entry without the fields in a tree with changes; result files that git tracks, or does not ignore.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';

const COMMIT = { file: 'build/results.xml', tests: ['test/**'], testedCommit: 'build/results.commit' };
const ARTIFACT = { file: 'build/results.xml', tests: ['test/**'], testedArtifact: { sha256: 'build/results.sha256', file: 'build/app.bin' } };
const NONE = '✗ [DS-1] COVERAGE-007 The design item is not covered in ts: no passing test';

// @verifies COVER-14-01, COVER-14-02, COVER-14-03
describe('check: what the test results are of', { timeout: 60_000 }, () => {
  let root: string;
  let directory: string;
  let output: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: directory, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = () => {
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', 'x');
    return git('rev-parse', 'HEAD');
  };
  const report = (...cases: [string, boolean][]) =>
    write('build/results.xml', `<testsuites>${cases.map(([name, passed]) => `<testcase name="${name}" file="test/a.test.ts">${passed ? '' : '<failure/>'}</testcase>`).join('')}</testsuites>`);
  /** The project, committed; `entry` is the one of `results`, and `folder` the folder of the project in its repository */
  const project = (entry: object | string, { ignore = 'node_modules\nbuild\n', folder = '' } = {}) => {
    directory = join(root, folder);
    write('.gitignore', ignore);
    write('node_modules/local/design-item.contract.yaml', stringify({ id: 'speckeeper.design-item', version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    write('ssot.config.yaml', stringify({ contracts: ['node_modules/local'], instances: [{ files: ['design.yaml'], contract: 'speckeeper.design-item@1.0.0' }] }));
    write('design.yaml', stringify({ id: 'DS-1', appliesTo: { languages: ['ts'] }, derivedFrom: 'record' }));
    write('src/a.ts', '// @implements DS-1\nexport const A = 1;\n');
    write('test/a.test.ts', "// @verifies DS-1\nit('adds', () => {});\n");
    write(
      'speckeeper.config.yaml',
      stringify({
        ssot: {
          fragments: [{ sources: ['src/**'], tests: ['test/**'] }],
          results: [entry],
          coverage: { mode: 'results', criteria: 'count' },
          requireRequirementTrace: { enforce: false, reason: 'no requirement here' },
        },
      }),
    );
    execFileSync('git', ['init', '-q'], { cwd: root });
    report(['adds', true]);
    return commit();
  };
  /** The errors of the check, those of the result files first */
  const errors = async () => {
    output.length = 0;
    process.exitCode = undefined;
    await checkCommand(undefined, {});
    const lines = output.join('\n').split('\n').filter((line) => /[✗⚠]|Check failed/.test(line)).map((line) => line.trim());
    expect(process.exitCode).toBe(lines.length > 0 ? 1 : undefined);
    const ofFiles = (line: string) => /✗ RESULT-0(01|08|09|10) /.test(line);
    return [...lines.filter(ofFiles), ...lines.filter((line) => !ofFiles(line))];
  };

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-result-target-'));
    output = [];
    vi.spyOn(process, 'cwd').mockImplementation(() => directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation((...args) => void output.push(args.join(' ')));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(root, { recursive: true, force: true });
  });

  describe('of a commit', () => {
    it('counts the results of HEAD in a clean working tree, in the folder of a repository too', async () => {
      for (const folder of ['', 'packages/a']) {
        const head = project(COMMIT, { folder });
        write('build/results.commit', `${head}\n`);
        expect(await errors()).toEqual([]);
        expect(output.join('\n')).toContain('Test results: 1 file, 1 result, tied to a test 1, tied to none 0');
      }
    });

    it('counts those of another commit as no result, and says both commits', async () => {
      const before = project(COMMIT);
      write('build/results.commit', before);
      const head = commit();
      expect(await errors()).toEqual([
        `✗ RESULT-008 The results of build/results.xml are of the commit ${before.slice(0, 12)} (build/results.commit), and HEAD is ${head.slice(0, 12)}: they count as no result`,
        '✗ COVERAGE-011 The coverage of mode results has no test result file to read',
        NONE,
      ]);
      expect(output.join('\n')).toContain('Test results: 0 files, 0 results');
    });

    it.each([
      ['is not there', undefined, 'build/results.commit cannot be read'],
      ['is empty', '', 'build/results.commit holds no commit'],
      ['holds a short commit', '1a2b3c4', 'build/results.commit holds no commit'],
      ['holds the name of a branch', 'main', 'build/results.commit holds no commit'],
      ['holds two lines', `${'a'.repeat(40)}\n${'b'.repeat(40)}`, 'build/results.commit holds no commit'],
    ])('counts them as no result when the file beside them %s', async (_, content, reason) => {
      project(COMMIT);
      if (content !== undefined) write('build/results.commit', content);
      expect(await errors()).toEqual([
        `✗ RESULT-009 Nothing tells what the results of build/results.xml are of (${reason}): they count as no result`,
        '✗ COVERAGE-011 The coverage of mode results has no test result file to read',
        NONE,
      ]);
    });

    it('counts them as no result without a commit in the repository', async () => {
      project(COMMIT);
      write('build/results.commit', 'a'.repeat(40));
      rmSync(join(root, '.git'), { recursive: true });
      execFileSync('git', ['init', '-q'], { cwd: root });
      git('add', '-A');
      expect((await errors())[0]).toBe('✗ RESULT-009 Nothing tells what the results of build/results.xml are of (the repository has no commit): they count as no result');
    });

    it.each([
      ['a changed file', () => write('src/a.ts', '// @implements DS-1\nexport const A = 2;\n'), 'src/a.ts'],
      ['a staged file', () => { write('src/b.ts', '// @implements DS-1\nexport const B = 2;\n'); git('add', '-A'); }, 'src/b.ts'],
      ['a new file', () => write('new/b.txt', 'b'), 'new/b.txt'],
      ['a file that is gone', () => rmSync(join(directory, '.gitignore')), '.gitignore, '],
      ['a file with a name of its own way', () => write('a b "ä".txt', 'b'), 'a b "ä".txt'],
      ['a file that git moved', () => git('mv', 'src/a.ts', 'src/c.ts'), 'src/c.ts'],
    ])('counts those of HEAD as no result in a working tree with %s that is not committed', async (_, change, name) => {
      const head = project(COMMIT);
      write('build/results.commit', head);
      change();
      const [first] = await errors();
      expect(first).toMatch(/^✗ RESULT-010 The results of build\/results\.xml are of no commit, as the working tree has changes that are not committed \(.*\): they count as no result$/);
      expect(first).toContain(`(${name}`);
    });

    it('lists a moved file by its new name alone, whatever the old one begins with', async () => {
      project(COMMIT);
      write('unit.txt', 'u');
      write('build/results.commit', commit());
      git('mv', 'unit.txt', 'b.txt');
      expect((await errors())[0]).toContain('(b.txt)');
    });

    describe('whatever the settings of git are', () => {
      /** The project with a submodule `sub`, whose changes the settings hide */
      const withSubmodule = () => {
        project(COMMIT);
        const origin = join(root, '..', `${basename(root)}-sub`);
        const inOrigin = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: origin, stdio: 'ignore' });
        mkdirSync(origin);
        try {
          inOrigin('init', '-q');
          for (const text of ['one', 'two']) {
            writeFileSync(join(origin, 'a.txt'), text);
            inOrigin('add', '-A');
            inOrigin('commit', '-q', '-m', text);
          }
          git('-c', 'protocol.file.allow=always', 'submodule', 'add', '-q', origin, 'sub');
        } finally {
          rmSync(origin, { recursive: true, force: true });
        }
        git('config', '-f', '.gitmodules', 'submodule.sub.ignore', 'all');
        git('config', 'diff.ignoreSubmodules', 'all');
        write('build/results.commit', commit());
      };

      it.each([
        ['a changed file in it', () => write('sub/a.txt', 'three')],
        ['a new file in it', () => write('sub/new.txt', 'new')],
        ['another commit of it', () => execFileSync('git', ['checkout', '-q', 'HEAD~1'], { cwd: join(directory, 'sub'), stdio: 'ignore' })],
      ])('finds a change of a submodule that the settings ignore: %s', async (_, change) => {
        withSubmodule();
        expect(await errors()).toEqual([]);
        change();
        expect((await errors())[0]).toMatch(/^✗ RESULT-010 .*\(sub\)/);
      });

      it('finds a new file with status.showUntrackedFiles=no', async () => {
        write_head();
        git('config', 'status.showUntrackedFiles', 'no');
        write('new.txt', 'x');
        expect((await errors())[0]).toContain('(new.txt)');
      });

      it('finds a change that a monitor of the files does not tell', async () => {
        write_head();
        writeFileSync(join(directory, '.git', 'monitor'), "#!/bin/sh\nprintf 'token\\0'\n", { mode: 0o755 });
        git('config', 'core.fsmonitor', '.git/monitor');
        git('config', 'core.fsmonitorHookVersion', '2');
        git('update-index', '--fsmonitor');
        git('status');
        write('src/a.ts', '// @implements DS-1\nexport const A = 22;\n');
        // the monitor hides the change from git itself
        expect(git('status', '--porcelain')).toBe('');
        expect((await errors())[0]).toContain('(src/a.ts)');
      });

      function write_head(): void {
        write('build/results.commit', project(COMMIT));
      }
    });

    it('lists the first of many changes, and the number of the others', async () => {
      const head = project(COMMIT);
      write('build/results.commit', head);
      for (let i = 0; i < 8; i++) write(`new/${i}.txt`, 'x');
      expect((await errors())[0]).toContain('(new/0.txt, new/1.txt, new/2.txt, new/3.txt, new/4.txt and 3 more)');
    });

    it('finds a change elsewhere in the repository of the folder', async () => {
      const head = project(COMMIT, { folder: 'packages/a' });
      write('build/results.commit', head);
      writeFileSync(join(root, 'packages/other.txt'), 'x');
      expect((await errors())[0]).toContain('(packages/other.txt)');
    });

    it('takes neither the result files nor the files beside them for a change', async () => {
      for (const folder of ['', 'packages/a']) {
        const head = project(COMMIT, { ignore: 'node_modules\n', folder }); // git tracks build/results.xml, and does not ignore the file beside it
        report(['adds', true], ['adds', true]);
        write('build/results.commit', head);
        expect(await errors()).toEqual([]);
      }
    });
  });

  describe('of an artifact', () => {
    const sha256 = (content: string) => createHash('sha256').update(content).digest('hex');

    it('counts the results of the artifact that is there, whatever the commit and the working tree are', async () => {
      project(ARTIFACT);
      write('build/app.bin', 'one');
      write('src/new.ts', '// @implements DS-1\nexport const B = 1;\n');
      for (const line of [sha256('one'), `${sha256('one').toUpperCase()}\n`, `${sha256('one')}  build/app.bin\n`, `${sha256('one')} *app.bin\n`]) {
        write('build/results.sha256', line);
        expect(await errors()).toEqual([]);
      }
    });

    it('counts those of another artifact as no result, and says both', async () => {
      project(ARTIFACT);
      write('build/app.bin', 'two');
      write('build/results.sha256', sha256('one'));
      expect(await errors()).toEqual([
        `✗ RESULT-008 The results of build/results.xml are of an artifact with the sha256 ${sha256('one').slice(0, 12)} (build/results.sha256), and that of build/app.bin is ${sha256('two').slice(0, 12)}: they count as no result`,
        '✗ COVERAGE-011 The coverage of mode results has no test result file to read',
        NONE,
      ]);
    });

    it('counts them as no result when the artifact or the file beside them does not tell', async () => {
      project(ARTIFACT);
      const reason = async () => /\((.*)\): they count/.exec((await errors())[0]!)?.[1];
      expect(await reason()).toBe('build/results.sha256 cannot be read');
      write('build/results.sha256', 'a'.repeat(40));
      expect(await reason()).toBe('build/results.sha256 holds no sha256');
      write('build/results.sha256', sha256('one'));
      expect(await reason()).toBe('build/app.bin cannot be read');
    });
  });

  it('fails by the entry, and lists no failure of the old results', async () => {
    project(COMMIT);
    write('build/results.commit', 'a'.repeat(40));
    report(['adds', false], ['another', false]);
    const lines = await errors();
    expect(lines.map((line) => line.split(' ').find((word) => /^[A-Z]+-\d{3}$/.test(word)))).toEqual(['RESULT-008', 'COVERAGE-011', 'COVERAGE-007']);
    // negative control: the same results of HEAD
    write('build/results.commit', git('rev-parse', 'HEAD'));
    expect((await errors()).map((line) => line.split(' ')[1])).toEqual(['RESULT-007', 'RESULT-003']);
  });

  it('fails without the coverage too, where a test without a result alone would not', async () => {
    project(COMMIT);
    write('speckeeper.config.yaml', stringify({ ssot: { fragments: [{ sources: ['src/**'], tests: ['test/**'] }], results: [COMMIT], requireRequirementTrace: { enforce: false, reason: 'none' } } }));
    commit();
    write('build/results.commit', 'a'.repeat(40));
    expect((await errors()).map((line) => line.split(' ')[1])).toEqual(['RESULT-008']);
  });

  it('says a pattern that matches no file, and not what no result is of', async () => {
    project({ ...COMMIT, file: 'build/none.xml' });
    expect((await errors())[0]).toBe('✗ RESULT-001 No test result file matches: build/none.xml');
    expect(output.join('\n')).not.toContain('RESULT-009');
  });

  it('reads the results as before without the fields', async () => {
    project({ file: COMMIT.file, tests: COMMIT.tests });
    write('new.txt', 'x');
    expect(await errors()).toEqual([]);
  });

  it('refuses a field of another form', async () => {
    project({ ...COMMIT, testedCommit: 1 });
    expect((await errors()).join('')).toContain('Check failed');
    expect(output.join('\n')).toContain('testedCommit is 1: write a string');
    project({ ...ARTIFACT, testedArtifact: { sha256: 'x' } });
    await errors();
    expect(output.join('\n')).toContain('testedArtifact has no field "file"');
  });
});
