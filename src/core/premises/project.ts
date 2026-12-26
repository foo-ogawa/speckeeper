/** The files of a project as the blocks of the graph of what the code uses (graph.ts): those of the inventory as they were read, and every other file that git tracks, which code may use too */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { basename, join, posix } from 'node:path';
import { normalizeLineEndings } from '../../utils/canonical.js';
import { codeOf, isUnreadProgram, prepareFragmentScanners, scanFile, UnreadableSyntaxError, wholeFileFingerprint, type Fragment, type FragmentLanguage } from '../fragments/index.js';
import { docsMatcher, fileFingerprint, type SsotInventory } from '../ssot-inventory.js';
import type { SsotSettings } from '../ssot-specs.js';
import type { Block, ProjectBlocks } from './types.js';

/** The files that decide nothing of what the code does: the settings of linters, formatters and git, the licence, the changes and the documents. The range of all files leaves them out */
// @implements FINGERPRINT-8
const LEFT_OUT = /^(?:\.git(?:ignore|attributes)|\.editorconfig|\.(?:eslint|prettier|stylelint)(?:rc|ignore)(?:\..+)?|(?:eslint|prettier|stylelint)\.config\..+|biome\.jsonc?|\.markdownlint.*|(?:LICEN[CS]E|CHANGELOG|README)(?:[.-].+)?)$/i;

// @implements FINGERPRINT-7
export interface ProjectFiles {
  project: ProjectBlocks;
  /** Whether a file is in the range of all files */
  inAll: (path: string) => boolean;
  /** The project has code of TypeScript or JavaScript in the settings, so that typescript is there to read it with */
  readsTypeScript: boolean;
}

/** A file of code with its fragments, and the hash of what it holds besides its declarations */
// @implements FINGERPRINT-7
interface Source {
  language: FragmentLanguage;
  content: string;
  fragments: readonly Fragment[];
  rest: () => string;
  /** Its syntax is not read */
  unread?: true;
}

/**
 * The blocks of all tracked files. `reviewDir` is the folder of the review, whose files are written by speckeeper: with them in a range, an evidence that is written would change the state
 * that it is of. The files of the SSOT are in no range of all files, as the relations tell which items a requirement rests on.
 */
// @implements FINGERPRINT-7, FINGERPRINT-8
export async function projectFiles(inventory: SsotInventory, { rootDir, settings, reviewDir }: { rootDir: string; settings: SsotSettings; reviewDir: string }): Promise<ProjectFiles> {
  const isDocument = docsMatcher(settings);
  const isOut = (path: string): boolean => LEFT_OUT.test(basename(path)) || isDocument(path) || inventory.isSsotFile(path);
  const tracked = new Set([...(inventory.tracked ?? [])].filter((path) => !path.startsWith(`${reviewDir}/`) && existsSync(join(rootDir, path))));
  const programs = new Set<string>();
  const sources = await sourcesOf(inventory, rootDir, tracked, programs);

  const blocks: Block[] = [];
  const ofFile = new Map<string, number[]>();
  for (const path of [...tracked].sort()) {
    const source = sources.get(path);
    if (source === undefined) {
      ofFile.set(path, [blocks.push({ path, line: 1, name: '<file>', kind: 'file', ...(programs.has(path) ? { isProgram: true as const } : {}), start: 0, end: 0, fingerprint: once(() => fileFingerprint(join(rootDir, path))), imports: () => [] }) - 1]);
      continue;
    }
    const { language, content, fragments, rest, unread } = source;
    ofFile.set(path, fragments.map(({ line, name, kind, start, end, fingerprint, imports }) => blocks.push({ path, line, name, kind, start, end, language, fingerprint, imports }) - 1));
    if (unread === true) ofFile.get(path)!.push(blocks.push({ path, line: 1, name: '<file>', kind: 'file', start: 0, end: content.length, language, fingerprint: rest, imports: () => [] }) - 1);
    else blocks.push({ path, line: 1, name: '<file>', kind: 'rest', start: 0, end: 0, language, fingerprint: rest, imports: () => [] });
  }

  const folders = new Map<string, string[]>();
  for (const path of tracked) {
    if (isOut(path)) continue;
    for (let folder = posix.dirname(path); folder !== '.'; folder = posix.dirname(folder)) void (folders.get(folder)?.push(path) ?? folders.set(folder, [path]));
  }
  return {
    project: { rootDir: realpathSync(rootDir), blocks, ofFile, sources, tracked, below: (folder) => folders.get(folder) ?? [], ignored: (paths) => ignoredByBuild(rootDir, paths) },
    inAll: (path) => !isOut(path), readsTypeScript: readsTypeScript(inventory),
  };
}

// @implements FINGERPRINT-7
const readsTypeScript = (inventory: SsotInventory): boolean => inventory.scanned.some(({ language }) => language === 'ts');

/** The files of code: those that the inventory read, and the others, which are read here. A file whose syntax is not read is one
 * block, and so is each of TypeScript in a project that has none in its settings and may lack typescript. The programs in other languages are added to `programs` */
// @implements FINGERPRINT-7
async function sourcesOf(inventory: SsotInventory, rootDir: string, tracked: ReadonlySet<string>, programs: Set<string>): Promise<Map<string, Source>> {
  const sources = new Map<string, Source>();
  for (const { path, language, content, fragments, rest } of inventory.scanned) if (tracked.has(path)) sources.set(path, { language, content: normalizeLineEndings(content), fragments, rest });
  const others = [...tracked].flatMap((path) => {
    if (sources.has(path)) return [];
    const read = once(() => readFileSync(join(rootDir, path), 'utf-8'));
    const code = codeOf(path, read);
    if (code !== undefined && 'unread' in code && isUnreadProgram(path)) programs.add(path);
    return code === undefined || 'unread' in code ? [] : [{ path, content: normalizeLineEndings(read()), language: code.language }];
  });
  await prepareFragmentScanners(new Set(others.map(({ language }) => language).filter((language) => language !== 'ts' || readsTypeScript(inventory))));
  for (const { path, content, language } of others) {
    const whole = (): Source => ({ language, content, fragments: [], rest: once(() => wholeFileFingerprint(content)), unread: true });
    if (language === 'ts' && !readsTypeScript(inventory)) {
      sources.set(path, whole());
      continue;
    }
    try {
      const { fragments, fileFingerprint: rest } = scanFile(path, content, { test: false })!;
      sources.set(path, { language, content, fragments, rest });
    } catch (e) {
      if (!(e instanceof UnreadableSyntaxError)) throw e;
      sources.set(path, whole());
    }
  }
  return sources;
}

/** A value that is made at the first call, and once */
// @implements FINGERPRINT-7
function once<T>(make: () => T): () => T {
  let made: { value: T } | undefined;
  return () => (made ??= { value: make() }).value;
}

/** Of the paths, those that are ignored as a file or as a folder: what is not there tells not which it is, and `dist/` of a `.gitignore` is of a folder only */
// @implements FINGERPRINT-8
function ignoredByBuild(rootDir: string, paths: readonly string[]): Set<string> {
  const found = ignoredPaths(rootDir, paths.flatMap((path) => [path, `${path}/`]));
  return new Set(paths.filter((path) => found.has(path) || found.has(`${path}/`)));
}

/** The paths that a `.gitignore` of the project ignores, whether they are there or not. The settings of git of the user are not asked: the same content would have other values */
// @implements FINGERPRINT-8
function ignoredPaths(rootDir: string, paths: readonly string[]): Set<string> {
  let output: string;
  try {
    output = execFileSync('git', ['-c', 'core.excludesFile=/dev/null', 'check-ignore', '--no-index', '-z', '-v', '--stdin'], { cwd: rootDir, input: paths.join('\0'), encoding: 'utf-8', maxBuffer: 1 << 30, stdio: ['pipe', 'pipe', 'ignore'] });
  } catch (e) {
    const { status, stdout = '' } = e as { status?: number; stdout?: string };
    // 1: none is ignored; else git refused one of them (one behind a symbolic link)
    if (status !== 1 && paths.length > 1) return new Set([paths.slice(0, paths.length >> 1), paths.slice(paths.length >> 1)].flatMap((half) => [...ignoredPaths(rootDir, half)]));
    output = status === 1 ? stdout : '';
  }
  const found = new Set<string>();
  const fields = output.split('\0');
  for (let k = 0; k + 3 < fields.length; k += 4) {
    const [source, , pattern, path] = fields.slice(k, k + 4) as [string, string, string, string];
    if (basename(source) === '.gitignore' && !pattern.startsWith('!')) found.add(path);
  }
  return found;
}
