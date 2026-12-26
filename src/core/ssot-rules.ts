/**
 * The checks of `check` over the SSOT, the fragments and the documents that each field of `ssot` turns on:
 * - `values`: two values of the design items and decisions for one `subject` and `property` whose `language` and `dialect` overlap differ; or
 *   the name of an error (`property: error`) is written in no fragment whose `@implements` names the item (the text is looked for as written;
 *   its meaning is not read).
 * - `docs`: a line of a Markdown document outside the embedoc marker blocks (`readEmbeds`), the front matter, its implementation marks
 *   (`<!-- @implements <ID> -->`, which the coverage of `doc` reads; another comment is text) and the generated
 *   documents aside.
 * - `requireUsecase`: a requirement names no use case in its `satisfiesTargets` and is not `derived`, or is `derived` without its `derivedRationale`.
 *
 * Apart from the settings, a requirement whose `acceptsInput` is true has an acceptance criterion of the kind `robust` (`checkRobustCriteria`).
 *
 * Each check counts what it saw and fails when it saw nothing. The fragments are the ones of the inventory (no source is read again); each
 * document is read once (`readDocuments`), for this check and for the coverage of `doc`.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { globMatcher } from '../utils/glob.js';
import {
  EMBEDOC_COMMENT_STYLES,
  frontMatterLength,
  HTML_COMMENT_STYLE,
  readEmbeds,
  type EmbedBlock,
  type MarkerCommentStyle,
  type OutsideText,
} from './docs-check.js';
import { annotationsIn } from './fragments/index.js';
import { docsMatcher, generatedMatcher, trackedFiles, tracedFragments, type SsotInventory } from './ssot-inventory.js';
import { REQUIREMENT_CONTRACTS } from './ssot-names.js';
import { reporterOf, type Report } from './ssot-issues.js';
import type { SsotIssue, SsotSettings, SsotSpecs, SsotValue } from './ssot-specs.js';

// @implements TRACE-20
export const USECASE_CONTRACT = 'speckeeper.usecase';

/** The settings turn on one of the checks */
// @implements VALUE-1, DOCS-3, TRACE-20
export function takesRules(settings: SsotSettings): boolean {
  return settings.values === true || settings.docs !== undefined || settings.requireUsecase === true;
}

/** `documents` are the documents of `docs` as `readDocuments` read them */
// @implements VALUE-1, DOCS-3, TRACE-20
export function checkSsotRules(
  specs: SsotSpecs,
  settings: SsotSettings,
  inventory: SsotInventory | undefined,
  documents: SsotDocument[] | undefined,
): { issues: SsotIssue[]; summary: string[] } {
  const issues: SsotIssue[] = [];
  const summary: string[] = [];
  const error = reporterOf(issues);
  if (settings.values === true) summary.push(checkValues(specs, inventory, error));
  if (settings.docs !== undefined) summary.push(checkDocs(documents ?? [], settings.docs, error));
  if (settings.requireUsecase === true) summary.push(...checkUsecases(specs, error));
  return { issues, summary };
}

// @implements VALUE-1
interface PlacedValue extends SsotValue {
  id: string;
  file: string;
}

/** A field left out is every language or dialect, so it overlaps any */
// @implements VALUE-1
const overlaps = (a: string | undefined, b: string | undefined): boolean => a === undefined || b === undefined || a === b;
// @implements VALUE-1
const scopeOf = (value: SsotValue): string =>
  [value.language === undefined ? '' : `language ${value.language}`, value.dialect === undefined ? '' : `dialect ${value.dialect}`].filter(Boolean).join(', ') ||
  'every language and dialect';

// @implements VALUE-1, VALUE-2
function checkValues(specs: SsotSpecs, inventory: SsotInventory | undefined, error: Report): string {
  const bySubject = new Map<string, PlacedValue[]>();
  let count = 0;
  for (const [id, item] of specs.items) {
    for (const value of item.values) {
      count++;
      const key = JSON.stringify([value.subject, value.property]);
      bySubject.set(key, [...(bySubject.get(key) ?? []), { ...value, id, file: item.file }]);
    }
  }
  if (count === 0) error('VALUES-001', 'No value of a design item or a decision was seen');

  let conflicts = 0;
  for (const values of bySubject.values()) {
    for (let i = 0; i < values.length; i++) {
      for (let j = i + 1; j < values.length; j++) {
        const [a, b] = [values[i]!, values[j]!];
        if (!overlaps(a.language, b.language) || !overlaps(a.dialect, b.dialect) || JSON.stringify(a.value) === JSON.stringify(b.value)) continue;
        conflicts++;
        error(
          'VALUES-002',
          `The ${a.property} of ${a.subject} is ${JSON.stringify(a.value)} in ${a.id} (${a.file}; ${scopeOf(a)}) and ${JSON.stringify(b.value)} in ${b.id} (${b.file}; ${scopeOf(b)})`,
          a.id,
        );
      }
    }
  }

  // The text of the fragments by the IDs that their @implements names
  const texts = new Map<string, string[]>();
  for (const fragment of inventory === undefined ? [] : tracedFragments(inventory)) {
    for (const id of fragment.implements) texts.set(id, [...(texts.get(id) ?? []), fragment.text]);
  }

  let errors = 0;
  let missing = 0;
  for (const [id, item] of specs.items) {
    for (const value of item.values) {
      if (value.property !== 'error') continue;
      errors++;
      const name = String(value.value);
      if ((texts.get(id) ?? []).some((text) => text.includes(name))) continue;
      missing++;
      error('VALUES-003', `The error ${JSON.stringify(name)} of ${id} is written in no fragment whose @implements names ${id} (${item.file})`, id);
    }
  }
  return `Values: ${count} (conflicting pairs ${conflicts}), error names: ${errors} (in no fragment ${missing})`;
}

/** A document of `docs`, with its marker blocks and its lines outside them (`readEmbeds`), read once; `content` is undefined when it could not be read */
// @implements DOCS-3, DOCS-8
export interface SsotDocument {
  path: string;
  content?: string;
  /** The comment style of its markers */
  style: MarkerCommentStyle;
  blocks: EmbedBlock[];
  /** The lines of text outside the marker blocks, the implementation marks aside */
  outside: OutsideText[];
  /** The lines outside the marker blocks that are its implementation marks, each with its IDs (`implements` holds them too) */
  marks: { line: number; ids: string[] }[];
  /**
   * The IDs that the document implements: the `id` of each of its `ssot_text` marker blocks, and the IDs of its implementation marks (a line
   * outside the blocks that is one comment of its comment style holding only `@implements` and IDs: `<!-- @implements DS-1 -->`)
   */
  implements: string[];
}

/** The lines outside the marker blocks of a document, split into its implementation marks (with their IDs) and its text */
// @implements DOCS-3, DOCS-8
function implementationMarks(blocks: EmbedBlock[], outside: OutsideText[], style: MarkerCommentStyle): Pick<SsotDocument, 'outside' | 'marks' | 'implements'> {
  const ids = blocks.flatMap((block) => (block.name === 'ssot_text' && block.attributes['id'] !== undefined ? [block.attributes['id']] : []));
  const text: OutsideText[] = [];
  const marks: SsotDocument['marks'] = [];
  for (const entry of outside) {
    const marked = markedIds(entry, style);
    if (marked === undefined) text.push(entry);
    else {
      marks.push({ line: entry.line, ids: marked });
      ids.push(...marked);
    }
  }
  return { outside: text, marks, implements: ids };
}

/** The IDs of a line that is an implementation mark, or undefined for any other line (another comment is text) */
// @implements DOCS-8
function markedIds({ line, text }: OutsideText, style: MarkerCommentStyle): string[] | undefined {
  const comment = text.trim();
  if (comment.length < style.start.length + style.end.length || !comment.startsWith(style.start) || !comment.endsWith(style.end)) return undefined;
  const inner = comment.slice(style.start.length, comment.length - style.end.length).trim();
  if (!inner.startsWith('@implements')) return undefined;
  const annotations = annotationsIn({ line, text: inner, style: 'line' });
  const ids = annotations.flatMap(([, list]) => list);
  return ids.length > 0 && annotations.every(([tag, , invalid]) => tag === 'implements' && invalid.length === 0) ? ids : undefined;
}

/**
 * The documents of `docs` (the generated documents aside), each read once, for the check of the documents and the coverage of `doc`
 * (`ssot-coverage.ts`), with the errors of the listing and of the reading. `tracked` are the files that git tracks, when the inventory has
 * listed them (or the message of the failure)
 */
// @implements DOCS-4, DOCS-5
export function readDocuments(
  rootDir: string,
  settings: SsotSettings,
  tracked: Iterable<string> | string = trackedFiles(rootDir),
): { documents: SsotDocument[]; issues: SsotIssue[] } {
  const issues: SsotIssue[] = [];
  const error = reporterOf(issues);
  if (typeof tracked === 'string') {
    error('SOURCE-001', `The files that git tracks cannot be listed in ${rootDir}: ${tracked}`);
    return { documents: [], issues };
  }
  const selects = docsMatcher(settings);
  const generated = generatedMatcher(settings);
  const styleOf = embedocStyles(rootDir, error);
  const documents: SsotDocument[] = [];
  for (const path of tracked) {
    if (!selects(path) || generated(path)) continue;
    const style = styleOf(path);
    let content: string;
    try {
      content = readFileSync(join(rootDir, path), 'utf-8');
    } catch (e) {
      error('DOCUMENT-001', `The document cannot be read (${path}:1): ${e instanceof Error ? e.message : String(e)}`);
      documents.push({ path, style, blocks: [], outside: [], marks: [], implements: [] });
      continue;
    }
    const { blocks, outside } = readEmbeds(content, style);
    documents.push({ path, content, style, blocks, ...implementationMarks(blocks, outside, style) });
  }
  return { documents, issues };
}

// @implements DOCS-3, DOCS-4
function checkDocs(documents: SsotDocument[], patterns: string[], error: Report): string {
  let outside = 0;
  for (const { path, content, outside: lines } of documents) {
    if (content === undefined) continue;
    const frontMatter = frontMatterLength(content);
    const frontMatterLines = frontMatter === 0 ? 0 : content.slice(0, frontMatter).replace(/\r?\n$/, '').split('\n').length;
    for (const { line, text } of lines) {
      if (line <= frontMatterLines) continue;
      outside++;
      error('DOCUMENT-002', `The line is outside the embedoc marker blocks (${path}:${line}): ${text.trim()}`);
    }
  }
  if (documents.length === 0) error('DOCUMENT-003', `No tracked document matches the globs of docs: ${patterns.join(', ')}`);
  return `Documents: ${documents.length} (lines outside the marker blocks ${outside})`;
}

/**
 * The comment style of the markers of a document: the `comment_style` of the first target of embedoc.config.yaml (in the folder of the
 * speckeeper config) whose pattern matches it, by the styles of embedoc and the `comment_styles` of the file; `html` without the file or a target.
 */
// @implements DOCS-5
function embedocStyles(rootDir: string, error: Report): (path: string) => MarkerCommentStyle {
  const file = join(rootDir, 'embedoc.config.yaml');
  if (!existsSync(file)) return () => HTML_COMMENT_STYLE;
  const config = (parseYaml(readFileSync(file, 'utf-8')) ?? {}) as {
    targets?: { pattern: string; comment_style?: string }[];
    comment_styles?: Record<string, MarkerCommentStyle>;
  };
  const styles = { ...EMBEDOC_COMMENT_STYLES, ...config.comment_styles };
  const targets = (config.targets ?? []).flatMap((target) => {
    const name = target.comment_style ?? 'html';
    const style = styles[name];
    if (style === undefined) {
      error('DOCUMENT-004', `embedoc.config.yaml names the unknown comment style ${JSON.stringify(name)} for ${target.pattern}`);
      return [];
    }
    return [{ matches: globMatcher(target.pattern.replace(/^\.\//, '')), style }];
  });
  return (path) => targets.find((target) => target.matches(path))?.style ?? HTML_COMMENT_STYLE;
}

// @implements TRACE-20
function checkUsecases(specs: SsotSpecs, error: Report): string[] {
  const usecases = new Set([...specs.items].filter(([, item]) => item.contract === USECASE_CONTRACT).map(([id]) => id));
  const requirements = [...specs.items].filter(([, item]) => REQUIREMENT_CONTRACTS.has(item.contract));
  let tied = 0;
  const derived: string[] = [];
  for (const [id, item] of requirements) {
    if (item.derived?.rationale.trim() === '') error('INSTANCE-006', `The requirement is derived and does not say why it is needed: write derivedRationale (${item.file})`, id);
    if (item.satisfiesTargets.some((target) => usecases.has(target))) tied++;
    else if (item.derived !== undefined) derived.push(id);
    else error('INSTANCE-004', `The requirement names no use case (${USECASE_CONTRACT}) in satisfiesTargets (${item.file})`, id);
  }
  if (requirements.length === 0) error('INSTANCE-005', 'No requirement was seen for requireUsecase');
  return [
    `Requirements that name a use case: ${tied} of ${requirements.length} (use cases ${usecases.size})`,
    `Requirements that name none and are derived: ${derived.length}${derived.length > 0 ? ` (${derived.join(', ')})` : ''}`,
  ];
}

/** A requirement that accepts input has a criterion of what happens with an input outside the normal use; one without the field is asked for none */
// @implements TRACE-25
export function checkRobustCriteria(specs: SsotSpecs, error: Report): void {
  for (const [id, item] of specs.items) {
    if (!item.acceptsInput || !REQUIREMENT_CONTRACTS.has(item.contract) || item.criteria.some((criterion) => criterion.kind === 'robust')) continue;
    error('INSTANCE-007', `The requirement accepts input and has no acceptance criterion of the kind robust (${item.file})`, id);
  }
}
