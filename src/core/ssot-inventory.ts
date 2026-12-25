/**
 * The inventory of the sources for `check`, by the fields `fragments`, `files`, `generated` and `vendored` of `ssot`: each file that git tracks
 * is in one role, each fragment names the IDs it implements or verifies, and each ID that a fragment or a setting names is one of the SSOT.
 *
 * It reads the list of the files once (`git ls-files` in the folder of the speckeeper config) and each file at most once. It does not read the
 * test results and does not count the coverage.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, extname, join, posix, resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { globMatcher } from '../utils/glob.js';
import {
  annotationsIn,
  detectLanguage,
  fragmentScanners,
  hasGeneratedMark,
  prepareFragmentScanners,
  scanFile,
  type AnnotatedFragment,
  type FragmentLanguage,
} from './fragments/index.js';
import {
  DECISION_CONTRACT,
  DESIGN_CONTRACT,
  idsOf,
  projectPath,
  REQUIREMENT_CONTRACTS,
  ssotRootOf,
  type SsotIssue,
  type SsotSettings,
  type SsotSpecs,
} from './ssot-specs.js';

export interface SsotInventory {
  issues: SsotIssue[];
  /** The IDs that the annotations name and no Instance has, with their places (`<file>:<line>`) */
  unknown: { id: string; location: string }[];
  /** The lines of the counts, for the summary of `check` */
  summary: string[];
  /** The files that were read fragment by fragment, with their fragments: for the coverage (`ssot-coverage.ts`), which reads no source again */
  scanned: ScannedSource[];
  /** The generated files, with the IDs of `by` and their language: for the coverage */
  generated: GeneratedSource[];
}

export interface ScannedSource {
  path: string;
  /** The language of the file */
  language: FragmentLanguage;
  /** The `targets` of the globs of `fragments` that select the file, when one has them: the languages that its fragments count for */
  targets?: FragmentLanguage[];
  fragments: AnnotatedFragment[];
}

export interface GeneratedSource {
  path: string;
  by: string[];
  /** The fragment language of the file, when it is of one */
  language?: FragmentLanguage;
}

/** The settings ask for the inventory: one of its fields is there */
export function takesInventory(settings: SsotSettings): boolean {
  return [settings.fragments, settings.files, settings.generated, settings.vendored].some((field) => field !== undefined);
}

type Role = 'sources' | 'tests' | 'files' | 'generated' | 'vendored';

interface RoleGlob {
  role: Role;
  pattern: string;
  matches: (path: string) => boolean;
  /** The ID of `by` (generated and vendored) */
  by?: string;
  /** The `targets` of the entry of `fragments` */
  targets?: FragmentLanguage[];
  /** The files that the glob selects */
  selected: number;
}

interface LanguageCount {
  files: number;
  implementations: number;
  tests: number;
}

/**
 * How far the `@implements` of an implementation fragment traces, from the nearest: to a requirement (through a design item derived from one
 * that satisfies a requirement), to a design item derived from a record or a standard, to a design item derived from the implementation, or to
 * no design item (no ID, or IDs of no design item or decision)
 */
type Trace = 'requirement' | 'record' | 'implementation' | 'none';
const TRACES: readonly Trace[] = ['requirement', 'record', 'implementation', 'none'];
const TRACE_LABELS: Record<Trace, string> = {
  requirement: 'reaching a requirement',
  record: 'reaching a design item from a record or a standard',
  implementation: 'reaching a design item from the implementation',
  none: 'reaching no design item',
};

/** The trace of one ID of `@implements`: a design item, or the design item that a decision refines */
function traceOf(specs: SsotSpecs, id: string): Trace {
  let item = specs.items.get(id);
  if (item?.contract === DECISION_CONTRACT) item = item.refinesTargets[0] === undefined ? undefined : specs.items.get(item.refinesTargets[0]);
  if (item?.contract !== DESIGN_CONTRACT) return 'none';
  const requirement = item.satisfiesTargets.some((target) => REQUIREMENT_CONTRACTS.has(specs.items.get(target)?.contract ?? ''));
  if (item.derivedFrom.includes('requirement') && requirement) return 'requirement';
  if (item.derivedFrom.includes('record') || item.derivedFrom.includes('standard')) return 'record';
  if (item.derivedFrom.includes('implementation')) return 'implementation';
  return 'none';
}

/** The kinds of files without declarations: by the extension, by the name (`Dockerfile`, `Dockerfile.<x>`) or by the folder of the CI workflows */
const WHOLE_FILE_EXTENSIONS = new Set(['.yaml', '.yml', '.plist']);

function isWholeFileKind(path: string): boolean {
  const name = basename(path);
  return WHOLE_FILE_EXTENSIONS.has(extname(path)) || name === 'Dockerfile' || name.startsWith('Dockerfile.') || path.startsWith('.github/workflows/');
}

/** The file modes of `git ls-files --stage` that are no file of the repository: a submodule and a symbolic link */
const NOT_FILES = new Set(['160000', '120000']);

/**
 * The registry of the output of `ssot-contracts compile-behaviors` (its file name by the language of the output): a generated file that lists,
 * one line each, `<comment> ssot-contracts sha256 <hex> <dir>/<file>` for the files of its folder; the comment is `#` in Python, `//` elsewhere.
 */
const REGISTRY_FILES: ReadonlyMap<string, string> = new Map([
  ['contracts.go', '//'],
  ['mod.rs', '//'],
  ['__init__.py', '#'],
  ['autoload.php', '//'],
]);
const REGISTRY_RECORD = /^([a-f0-9]{64}) (\S+)$/;

/** A placeholder of an output path of `generate` (`{id}`, `{<name>}`); its value may hold `/` */
const OUTPUT_PLACEHOLDER = /\{[^{}]*\}/g;

export async function checkSsotInventory(specs: SsotSpecs, rootDir: string, settings: SsotSettings, configFile?: string): Promise<SsotInventory> {
  const inventory: SsotInventory = { issues: [], unknown: [], summary: [], scanned: [], generated: [] };
  const error = (message: string, specId?: string): void => void inventory.issues.push({ severity: 'error', message, ...(specId ? { specId } : {}) });
  const ssotRoot = ssotRootOf(rootDir, settings);

  const tracked = trackedFiles(rootDir);
  if (typeof tracked === 'string') {
    error(`The files that git tracks cannot be listed in ${rootDir}: ${tracked}`);
    return inventory;
  }
  const trackedSet = new Set(tracked);
  const contents = new Map<string, string | undefined>();
  const read = (path: string): string | undefined => {
    if (!contents.has(path)) {
      try {
        contents.set(path, readFileSync(join(rootDir, path), 'utf-8'));
      } catch (e) {
        contents.set(path, undefined);
        error(`The tracked file cannot be read (${path}:1): ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    return contents.get(path);
  };

  const known = new Set(idsOf(specs));
  const instanceIds = new Set(specs.ids);
  const seen = new Set<string>();
  const contractOf = (id: string): string | undefined => specs.items.get(id)?.contract;
  const annotations = (path: string, line: number, tag: 'implements' | 'verifies', ids: string[]): void => {
    for (const id of ids) {
      seen.add(id);
      if (!known.has(id)) {
        inventory.unknown.push({ id, location: `${path}:${line}` });
        continue;
      }
      const contract = contractOf(id);
      if (tag === 'implements' && contract !== DESIGN_CONTRACT && contract !== DECISION_CONTRACT) {
        error(`@implements names "${id}", ${contract === undefined ? 'an acceptance criterion' : `an item of ${contract}`}: name a design item or a decision (${path}:${line})`, id);
      }
      if (tag === 'verifies' && contract !== undefined && contract !== DESIGN_CONTRACT && contract !== DECISION_CONTRACT && !REQUIREMENT_CONTRACTS.has(contract)) {
        error(`@verifies names "${id}", an item of ${contract}: name a design item, a decision, a requirement or an acceptance criterion (${path}:${line})`, id);
      }
    }
  };

  // How far each implementation fragment traces: the design item that its @implements names, or that a decision it names refines
  const traces: Record<Trace, string[]> = { requirement: [], record: [], implementation: [], none: [] };
  const trace = (path: string, line: number, name: string, ids: string[]): void => {
    const reached = ids.map((id) => traceOf(specs, id)).reduce((best, next) => (TRACES.indexOf(next) < TRACES.indexOf(best) ? next : best), 'none' as Trace);
    traces[reached].push(`${path}:${line} ${name}`);
    if (settings.requireRequirementTrace && (reached === 'record' || reached === 'implementation')) {
      error(`"${name}" traces to a design item that is derived from ${reached === 'record' ? 'a record or a standard' : 'the implementation'}, not to a requirement (${path}:${line})`);
    }
  };

  // The IDs that two Instances share, or an Instance and an acceptance criterion: an annotation of the ID would name both
  if (settings.fragments !== undefined) {
    for (const [id, owners] of specs.owners) {
      if (owners.length < 2) continue;
      const held = owners.map((o) => `${o.contract}${o.criterion ? ' (acceptance criterion)' : ''} in ${projectPath(rootDir, resolve(ssotRoot, o.location))}`);
      error(`The ID "${id}" is held by ${owners.length} items: ${held.join('; ')}`, id);
    }
  }

  const globs: RoleGlob[] = [
    ...(settings.fragments ?? []).flatMap((entry) => [
      ...(entry.sources ?? []).map((pattern) => roleGlob('sources', pattern, undefined, entry.targets)),
      ...(entry.tests ?? []).map((pattern) => roleGlob('tests', pattern, undefined, entry.targets)),
    ]),
    ...(settings.files ?? []).flatMap((entry) => entry.files.map((pattern) => roleGlob('files', pattern))),
    ...(['generated', 'vendored'] as const).flatMap((role) =>
      (settings[role] ?? []).flatMap((entry) => {
        if (!instanceIds.has(entry.by)) error(`${role} names the ID "${entry.by}" in by, which no Instance has`, entry.by);
        return entry.files.map((pattern) => roleGlob(role, pattern, entry.by));
      }),
    ),
  ];

  // The SSOT itself: the Instance files, ssot.config.yaml and the speckeeper config
  const ssotFiles = new Set([...specs.files, projectPath(rootDir, join(ssotRoot, 'ssot.config.yaml'))]);
  if (configFile !== undefined) ssotFiles.add(projectPath(rootDir, configFile));

  const outputOf = settings.generated === undefined ? undefined : generateOutputs(rootDir, ssotRoot, read);
  const registries = new Map<string, Map<string, string>>();
  const fragmentFiles: { path: string; role: 'sources' | 'tests'; content: string; language: FragmentLanguage; targets?: FragmentLanguage[] }[] = [];
  let wholeFiles = 0;
  let generatedFiles = 0;
  let vendoredFiles = 0;

  for (const path of tracked) {
    if (ssotFiles.has(path)) continue;
    const hits = globs.filter((glob) => glob.matches(path));
    for (const glob of hits) glob.selected++;
    const roles = [...new Set(hits.map((glob) => glob.role))];
    if (roles.length > 1) {
      error(`The file is in the globs of ${roles.join(' and ')}, which give it different roles (${path}:1)`);
      continue;
    }
    const role = roles[0];
    if (role === undefined) {
      if (settings.fragments === undefined) continue;
      if (isWholeFileKind(path) || languageOf(path, read) !== undefined) {
        error(`The file is in no glob of fragments, files, generated or vendored (${path}:1)`);
      }
      continue;
    }
    if (role === 'vendored') {
      vendoredFiles++;
      continue;
    }
    const content = read(path);
    if (content === undefined) continue;
    const language = detectLanguage(path, content);
    if (role === 'sources' || role === 'tests') {
      if (language === undefined) error(`The file of ${role} is of no fragment language (${path}:1)`);
      else {
        const targets = [...new Set(hits.flatMap((glob) => glob.targets ?? []))];
        fragmentFiles.push({ path, role, content, language, ...(targets.length > 0 ? { targets } : {}) });
      }
    } else if (role === 'files') {
      wholeFiles++;
      if (language !== undefined) {
        error(`files takes a file without declarations, and this file is of the language ${language}: put it in fragments (${path}:1)`);
        continue;
      }
      const head = headAnnotations(content);
      if (head.length === 0) error(`The file has no @implements in the comments at its head (${path}:1)`);
      for (const { line, ids } of head) annotations(path, line, 'implements', ids);
      trace(path, head[0]?.line ?? 1, '<file>', head.flatMap(({ ids }) => ids));
    } else {
      generatedFiles++;
      inventory.generated.push({ path, by: [...new Set(hits.map((glob) => glob.by!))], ...(language === undefined ? {} : { language }) });
      const registered = registeredHash(path, trackedSet, registries, read);
      const hash = registered === undefined ? undefined : createHash('sha256').update(content).digest('hex');
      if (registered !== undefined && registered !== hash) {
        error(`The sha256 of the generated file differs from the one that the registry of ssot-contracts lists (${path}:1)`);
      } else if (registered === undefined && !hasGeneratedMark(content) && !outputOf?.(path)) {
        error(
          `The generated file has no mark of a generated file (\`generated\` and \`do not edit\` on one of its first 10 lines) and is no output of ssot-contracts (${path}:1)`,
        );
      }
    }
  }

  await prepareFragmentScanners(new Set(fragmentFiles.map((file) => file.language)));
  const counts = new Map<FragmentLanguage, LanguageCount>();
  let annotated = 0;
  for (const { path, role, content, targets } of fragmentFiles) {
    const scanned = scanFile(path, content, { test: role === 'tests' })!;
    inventory.scanned.push({ path, language: scanned.language, ...(targets === undefined ? {} : { targets }), fragments: scanned.fragments });
    const count = counts.get(scanned.language) ?? { files: 0, implementations: 0, tests: 0 };
    counts.set(scanned.language, count);
    count.files++;
    for (const fragment of scanned.fragments) {
      const test = fragment.kind === 'test';
      if (test) count.tests++;
      else count.implementations++;
      if (fragment.implements.length + fragment.verifies.length > 0) annotated++;
      if (test && fragment.verifies.length === 0) error(`The test "${fragment.name}" has no @verifies (${path}:${fragment.line})`);
      if (!test && fragment.implements.length === 0) error(`The ${fragment.kind} "${fragment.name}" has no @implements (${path}:${fragment.line})`);
      if (!test) trace(path, fragment.line, fragment.name, fragment.implements);
      for (const comment of fragment.leadingComments) {
        if (comment.style !== 'line') continue;
        for (const [tag, ids] of annotationsIn(comment)) annotations(path, comment.line, tag, ids);
      }
    }
    for (const misplaced of scanned.misplacedAnnotations) {
      error(`@${misplaced.tag} in a ${misplaced.style} comment is not read: write it in a line comment (${path}:${misplaced.line})`);
    }
  }

  for (const glob of globs) {
    if (glob.selected === 0) error(`No tracked file matches the glob of ${glob.role}: ${glob.pattern}`);
  }
  const total = [...counts.values()].reduce((sum, count) => ({ implementations: sum.implementations + count.implementations, tests: sum.tests + count.tests }), { implementations: 0, tests: 0 });
  const nothing = (kind: string): void => error(`No ${kind} was seen`);
  if (globs.some((glob) => glob.role === 'sources') && total.implementations === 0) nothing('implementation fragment');
  if (globs.some((glob) => glob.role === 'tests') && total.tests === 0) nothing('test fragment');
  if (settings.fragments !== undefined) {
    if (annotated === 0) nothing('annotated fragment');
    if (seen.size === 0) nothing('ID in an annotation');
  }

  const languages = (Object.keys(fragmentScanners) as FragmentLanguage[]).filter((language) => counts.has(language));
  const perLanguage = languages.map((language) => {
    const count = counts.get(language)!;
    return `${language} ${count.files} file${count.files === 1 ? '' : 's'} (implementation ${count.implementations}, test ${count.tests})`;
  });
  inventory.summary.push(
    `Fragments: ${perLanguage.length > 0 ? perLanguage.join(', ') : 'none'}`,
    `Annotated fragments: ${annotated}, IDs seen: ${seen.size}, files: ${wholeFiles}, generated: ${generatedFiles}, vendored: ${vendoredFiles}`,
  );
  const traced = TRACES.map((kind) => `${TRACE_LABELS[kind]} ${traces[kind].length}`).join(', ');
  inventory.summary.push(`Implementation fragments: ${traced}`);
  for (const kind of TRACES) {
    if (traces[kind].length > 0) inventory.summary.push(`${TRACE_LABELS[kind]}:`, ...traces[kind].map((entry) => `  ${entry}`));
  }
  const requirements = [...specs.items].filter(([, item]) => REQUIREMENT_CONTRACTS.has(item.contract));
  const designed = new Set([...specs.items.values()].filter((item) => item.contract === DESIGN_CONTRACT).flatMap((item) => item.satisfiesTargets));
  const listed = (label: string, ids: string[]): string => `${label} ${ids.length}${ids.length > 0 ? ` (${ids.join(', ')})` : ''}`;
  inventory.summary.push(
    `Requirement states: ${[
      listed('unconfirmed', requirements.filter(([, item]) => item.confirmation === 'unconfirmed').map(([id]) => id)),
      listed('without a basis of kind decision', requirements.filter(([, item]) => !item.basisKinds.includes('decision')).map(([id]) => id)),
      listed('satisfied by no design item', requirements.filter(([id]) => !designed.has(id)).map(([id]) => id)),
    ].join(', ')}`,
    'The coverage is counted by language, not by database (dialects).',
  );
  return inventory;
}

function roleGlob(role: Role, pattern: string, by?: string, targets?: FragmentLanguage[]): RoleGlob {
  return { role, pattern, matches: globMatcher(pattern), selected: 0, ...(by === undefined ? {} : { by }), ...(targets === undefined ? {} : { targets }) };
}

/** The files that git tracks, relative to `rootDir` (submodules and symbolic links aside), or the message of the failure */
function trackedFiles(rootDir: string): string[] | string {
  let listing: string;
  try {
    listing = execFileSync('git', ['ls-files', '-z', '--stage'], { cwd: rootDir, encoding: 'utf-8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
  const files = new Set<string>();
  for (const entry of listing.split('\0')) {
    // `<mode> <object> <stage>\t<path>`
    const tab = entry.indexOf('\t');
    if (tab < 0 || NOT_FILES.has(entry.slice(0, entry.indexOf(' ')))) continue;
    files.add(entry.slice(tab + 1));
  }
  return [...files];
}

/** The language of a file: by its extension, and by its `#!` line only when it has none (then it is read) */
function languageOf(path: string, read: (path: string) => string | undefined): FragmentLanguage | undefined {
  if (extname(path) !== '') return detectLanguage(path, '');
  const content = read(path);
  return content === undefined ? undefined : detectLanguage(path, content);
}

/**
 * The `@implements` of the comments at the head of a file without declarations: the lines before its first line of content, each blank, a
 * `#` comment or a one-line `<!-- -->` comment; the XML declaration and the document type (`<?xml`, `<!DOCTYPE`) come before the comments of
 * an XML file (a plist), so they are passed over.
 */
function headAnnotations(content: string): { line: number; ids: string[] }[] {
  const found: { line: number; ids: string[] }[] = [];
  let start = 0;
  for (let line = 1; start <= content.length; line++) {
    const end = content.indexOf('\n', start);
    const text = content.slice(start, end < 0 ? undefined : end).trim();
    start = end < 0 ? content.length + 1 : end + 1;
    let comment: string;
    if (text === '' || text.startsWith('<?xml') || text.startsWith('<!DOCTYPE')) continue;
    if (text.startsWith('#')) comment = text.slice(1);
    else if (text.startsWith('<!--') && text.endsWith('-->')) comment = text.slice(4, -3);
    else break;
    for (const [tag, ids] of annotationsIn({ line, text: comment, style: 'line' })) {
      if (tag === 'implements') found.push({ line, ids });
    }
  }
  return found;
}

/** The test whether a path is an output of `generate` of ssot.config.yaml: the output paths, a placeholder matching any value */
function generateOutputs(rootDir: string, ssotRoot: string, read: (path: string) => string | undefined): (path: string) => boolean {
  const config = read(projectPath(rootDir, join(ssotRoot, 'ssot.config.yaml')));
  const outputs = ((config === undefined ? undefined : (parseYaml(config) as { generate?: { output: string }[] } | null))?.generate ?? []).map((binding) => {
    const full = projectPath(rootDir, resolve(ssotRoot, binding.output.replace(OUTPUT_PLACEHOLDER, '\0')));
    return new RegExp(`^${full.split('\0').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+')}$`);
  });
  return (path) => outputs.some((output) => output.test(path));
}

/**
 * The sha256 that the registry of ssot-contracts lists for `path`, if one does: the registry is in the folder above the folder of the file
 * (the records are `<dir>/<file>`), and is itself a tracked, generated file.
 */
function registeredHash(
  path: string,
  tracked: Set<string>,
  registries: Map<string, Map<string, string>>,
  read: (path: string) => string | undefined,
): string | undefined {
  const folder = posix.dirname(posix.dirname(path));
  const record = posix.relative(folder, path);
  for (const [name, comment] of REGISTRY_FILES) {
    const registry = folder === '.' ? name : `${folder}/${name}`;
    if (registry === path || !tracked.has(registry)) continue;
    let records = registries.get(registry);
    if (records === undefined) {
      records = new Map();
      const content = read(registry);
      if (content !== undefined && hasGeneratedMark(content)) {
        const prefix = `${comment} ssot-contracts sha256 `;
        for (const line of content.split('\n')) {
          const match = line.startsWith(prefix) ? REGISTRY_RECORD.exec(line.slice(prefix.length)) : null;
          if (match) records.set(match[2]!, match[1]!);
        }
      }
      registries.set(registry, records);
    }
    const hash = records.get(record);
    if (hash !== undefined) return hash;
  }
  return undefined;
}
