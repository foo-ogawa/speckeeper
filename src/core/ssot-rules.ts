/**
 * The checks of `check` over the SSOT, the fragments and the documents that each field of `ssot` turns on:
 * - `values`: two values of the design items and decisions for one `subject` and `property` whose `language` and `dialect` overlap differ; or
 *   the name of an error (`property: error`) is written in no fragment whose `@implements` names the item (the text is looked for as written;
 *   its meaning is not read); or a value with `inCode: true` is no literal of such a fragment (`ssot-values.ts`).
 * - `docs`: a line of a Markdown document outside the embedoc marker blocks (`readEmbeds`), the front matter, its implementation marks
 *   (`<!-- @implements <ID> -->`, which the coverage of `doc` reads; another comment is text) and the generated
 *   documents aside; or the text of a `ssot_text` block is not the one that the SSOT has now.
 * - `requireUsecase`: a requirement names no use case in its `satisfiesTargets` and is not `derived`, or is `derived` instead and has no `derivedRationale`.
 *
 * Apart from the settings, by the fields of the items: a requirement whose `acceptsInput` is true has an acceptance criterion of the kind `robust`
 * (`checkRobustCriteria`), two items that exclude each other (`excludesTargets`) are not both in force (`checkExclusions`), and a contradiction that a
 * reader found between two requirements (`relationFindings`) has its resolution (`checkContradictions`).
 *
 * Each check counts what it saw and fails when it saw nothing. The fragments are the ones of the inventory (no source is read again); each
 * document is read once (`readDocuments`), for this check and for the coverage of `doc`.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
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
import { lineIndex } from './fragments/common.js';
import { annotationsIn } from './fragments/index.js';
import { docsMatcher, generatedMatcher, trackedFiles, tracedFragments, type SsotInventory } from './ssot-inventory.js';
import { REQUIREMENT_CONTRACTS, ssotRootOf } from './ssot-names.js';
import { ssotTextOf } from './ssot-text.js';
import { codeOfItems, languagesWithout, onlyInFiles } from './ssot-values.js';
import { reporterOf, type Report } from './ssot-issues.js';
import type { SsotIssue, SsotItem, SsotSettings, SsotSpecs, SsotValue } from './ssot-specs.js';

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
  rootDir: string,
  settings: SsotSettings,
  inventory: SsotInventory | undefined,
  documents: SsotDocument[] | undefined,
): { issues: SsotIssue[]; summary: string[] } {
  const issues: SsotIssue[] = [];
  const summary: string[] = [];
  const error = reporterOf(issues);
  if (settings.values === true) summary.push(checkValues(specs, inventory, error));
  if (settings.docs !== undefined) {
    summary.push(checkDocs(documents ?? [], settings.docs, error));
    checkSsotTexts(specs, rootDir, ssotRootOf(rootDir, settings), documents ?? [], error);
  }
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

// @implements VALUE-1, VALUE-2, VALUE-3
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
  // the name of an error is looked for above, in the text of any fragment
  const inCode = [...specs.items].flatMap(([id, item]) => item.values.filter((value) => value.inCode === true && value.property !== 'error').map((value) => ({ id, item, value })));
  const codeOf = codeOfItems(inCode.length > 0 ? inventory : undefined);
  let lacking = 0;
  for (const { id, item, value } of inCode) {
    const files = onlyInFiles(item, value);
    if (files.length > 0) {
      lacking++;
      error('VALUES-005', `The ${value.property} of ${value.subject} in ${id} (${item.file}) has inCode, which is checked in the code of fragments only, and it is a value of ${files.join(', ')}: leave inCode out, or give the value the language of the code that holds it`, id);
      continue;
    }
    const languages = languagesWithout(item, value, codeOf(id));
    if (languages.length === 0) continue;
    lacking++;
    error('VALUES-004', `The ${value.property} of ${value.subject} is ${JSON.stringify(value.value)} in ${id} (${item.file}), and no code of ${languages.join(', ')} whose @implements names ${id} holds that value`, id);
  }
  return (
    `Values: ${count} (conflicting pairs ${conflicts}), error names: ${errors} (in no fragment ${missing})` +
    (inCode.length > 0 ? `, values that the code holds: ${inCode.length} (missing ${lacking})` : '')
  );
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
 * Each `ssot_text` block of the SSOT of the settings holds the text that the embed writes now (`ssotTextOf`). A block of another `root`, and one whose
 * attributes hold a variable of the front matter (`${…}`), which embedoc fills in, are passed over.
 */
// @implements DOCS-14
function checkSsotTexts(specs: SsotSpecs, rootDir: string, ssotRoot: string, documents: SsotDocument[], error: Report): void {
  for (const { path, content, blocks } of documents) {
    if (content === undefined) continue;
    const lineOf = lineIndex(content);
    for (const { name, attributes, start, text } of blocks) {
      const { id, field, root } = attributes;
      if (name !== 'ssot_text' || id === undefined || [id, field, root].some((value) => value?.includes('${')) || resolve(rootDir, root ?? '.') !== ssotRoot) continue;
      const item = specs.items.get(id);
      const found = item === undefined ? { problem: `no Instance has the ID ${id}` } : ssotTextOf(item.contract, item.fields, field);
      const at = `${path}:${lineOf(start)}`;
      if ('problem' in found) error('DOCUMENT-006', `The ssot_text block names what the SSOT does not have (${at}): ${found.problem}`, id);
      else if (found.text.replace(/\r\n/g, '\n') !== text) error('DOCUMENT-005', `The text of the ssot_text block is not the one of the SSOT (${at}): run embedoc build`, id);
    }
  }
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
    // the use case says why a requirement is needed, and derivedRationale does where there is none
    if (item.satisfiesTargets.some((target) => usecases.has(target))) tied++;
    else if (item.derived !== undefined) {
      derived.push(id);
      if (item.derived.rationale.trim() === '') error('INSTANCE-006', `The requirement is derived and does not say why it is needed: write derivedRationale (${item.file})`, id);
    }
    else error('INSTANCE-004', `The requirement names no use case (${USECASE_CONTRACT}) in satisfiesTargets (${item.file})`, id);
  }
  if (requirements.length === 0) error('INSTANCE-005', 'No requirement was seen for requireUsecase');
  return [
    `Requirements that name a use case: ${tied} of ${requirements.length} (use cases ${usecases.size})`,
    `Requirements that name none and are derived: ${derived.length}${derived.length > 0 ? ` (${derived.join(', ')})` : ''}`,
  ];
}

/**
 * Two items of which one excludes the other (`excludesTargets`, written on either side) are not both in force in one place. An item is in force when it is
 * in the SSOT, but for a requirement that is not confirmed, which is a proposal; its place is the languages and the databases of its `appliesTo`,
 * every one without them.
 */
// @implements TYPE-10
export function checkExclusions(specs: SsotSpecs, error: Report): void {
  const said = new Set<string>();
  const inForce = (item: SsotItem): boolean => item.confirmation !== 'unconfirmed';
  /** What two lists have both, where an empty list is every one; undefined when they have nothing */
  const common = (a: string[], b: string[]): string[] | undefined => {
    if (a.length === 0 || b.length === 0) return a.length === 0 ? b : a;
    const both = a.filter((each) => b.includes(each));
    return both.length > 0 ? both : undefined;
  };
  for (const [id, item] of specs.items) {
    for (const target of item.excludes) {
      const other = specs.items.get(target);
      const pair = [id, target].sort().join('\0');
      // an ID that no Instance has is an error of the relation (`ssot validate`)
      if (other === undefined || said.has(pair) || !inForce(item) || !inForce(other)) continue;
      const languages = common(item.languages, other.languages);
      const dialects = common(item.dialects, other.dialects);
      if (languages === undefined || dialects === undefined) continue;
      said.add(pair);
      const places = [...languages, ...dialects];
      error('INSTANCE-008', `${id} (${item.file}) and ${target} (${other.file}) exclude each other, and both are in force${places.length > 0 ? ` in ${places.join(', ')}` : ''}`, id);
    }
  }
}

/**
 * Each contradiction that a reader found between two requirements (`relationFindings`, on either of them) has its resolution; one error for the two. The
 * check reads no text: it finds no contradiction, and does not tell whether a resolution resolves one.
 */
// @implements TRACE-28
export function checkContradictions(specs: SsotSpecs, error: Report): void {
  const said = new Set<string>();
  for (const [id, item] of specs.items) {
    for (const { target, finding, note, resolution } of item.findings) {
      const pair = [id, target].sort().join('\0');
      if (finding !== 'contradiction' || (resolution ?? '').trim() !== '' || said.has(pair)) continue;
      said.add(pair);
      const other = specs.items.get(target);
      error('INSTANCE-009', `${id} (${item.file}) and ${target}${other === undefined ? '' : ` (${other.file})`} were found to contradict each other, and no resolution is recorded: ${note}`, id);
    }
  }
}

/** A requirement that accepts input has a criterion of what happens with an input outside the normal use; one without the field is asked for none */
// @implements TRACE-25
export function checkRobustCriteria(specs: SsotSpecs, error: Report): void {
  for (const [id, item] of specs.items) {
    if (!item.acceptsInput || !REQUIREMENT_CONTRACTS.has(item.contract) || item.criteria.some((criterion) => criterion.kind === 'robust')) continue;
    error('INSTANCE-007', `The requirement accepts input and has no acceptance criterion of the kind robust (${item.file})`, id);
  }
}
