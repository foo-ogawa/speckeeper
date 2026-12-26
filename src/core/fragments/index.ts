/**
 * The fragments of one source file and the IDs that their comments name: the languages and how a file's language is told, the reading of
 * `@implements` and `@verifies`, and the mark of a generated file.
 */
import { basename, extname } from 'node:path';
import { normalizeLineEndings } from '../../utils/canonical.js';
import { SPEC_ID_SOURCE } from '../spec-id.js';
import type { Fragment, FragmentLanguage, FragmentScanner, LeadingComment, ScanOptions } from './types.js';
import type { SourceComment } from './common.js';
import { loadTypeScript, tsExtensions, tsScanner } from './ts.js';
import { goScanner } from './go.js';
import { rustScanner } from './rust.js';
import { shellScanner } from './shell.js';
import { pythonScanner } from './python.js';
import { phpScanner } from './php.js';
import { swiftScanner } from './swift.js';
import { cScanner } from './c.js';

export type { Fragment, FragmentLanguage, FragmentScanner, ImportedName, LeadingComment } from './types.js';
export { UnreadableSyntaxError } from './types.js';
export { wholeFileFingerprint } from './common.js';

/** The scanner of each language */
// @implements FRAG-1
export const fragmentScanners: Readonly<Record<FragmentLanguage, FragmentScanner>> = {
  ts: tsScanner,
  go: goScanner,
  rust: rustScanner,
  shell: shellScanner,
  python: pythonScanner,
  php: phpScanner,
  swift: swiftScanner,
  c: cScanner,
};

/** The language of each file extension */
// @implements FRAG-1
const EXTENSIONS: ReadonlyMap<string, FragmentLanguage> = new Map<string, FragmentLanguage>([
  ...tsExtensions.map((extension): [string, FragmentLanguage] => [extension, 'ts']),
  ['.go', 'go'],
  ['.rs', 'rust'],
  ['.sh', 'shell'], ['.bash', 'shell'], ['.zsh', 'shell'], ['.bats', 'shell'], ['.command', 'shell'],
  ['.py', 'python'],
  ['.php', 'php'],
  ['.swift', 'swift'],
  ['.c', 'c'], ['.h', 'c'],
]);

/**
 * The extensions of source code whose language is not read, and that is counted by the file: general languages, scripts, components of a page,
 * definitions of data, templates, styles and pages, and rules of a build. One that files of another kind may have too (`.tpl`, `.r`) is here when what
 * they hold is mostly code or a template. Documents and values (`.md`, `.json`, `.toml`, `.csv`) are not here: the summary of `check` counts them.
 */
// @implements FRAG-1, TRACE-11
const UNREAD_PROGRAMS: readonly string[] = [
  '.rb', '.pl', '.pm', '.java', '.kt', '.kts', '.lua', '.cs', '.cpp', '.cc', '.cxx', '.hpp', '.hh', '.hxx', '.m', '.mm', '.scala', '.dart', '.ex', '.exs', '.R', '.r',
  '.groovy', '.clj', '.cljs', '.erl', '.hs', '.jl', '.zig',
  '.ksh', '.fish', '.ps1', '.psm1', '.awk', '.bat', '.cmd',
  '.vue', '.svelte', '.astro',
  '.mk', '.cmake',
];
// @implements FRAG-1, TRACE-11
const UNREAD_EXTENSIONS: ReadonlySet<string> = new Set([
  ...UNREAD_PROGRAMS,
  '.sql', '.prisma', '.graphql', '.gql', '.proto', '.tf', '.hcl',
  '.hbs', '.handlebars', '.mustache', '.ejs', '.njk', '.liquid', '.jinja', '.jinja2', '.j2', '.pug', '.haml', '.erb', '.twig', '.tpl', '.tmpl', '.template',
  '.css', '.scss', '.sass', '.less', '.html', '.htm',
]);

/** The names of source code whose language is not read: the rules of a build, and the scripts of tools that take them by their name */
// @implements FRAG-1, TRACE-11
const UNREAD_NAMES: ReadonlySet<string> = new Set(['Makefile', 'makefile', 'GNUmakefile', 'CMakeLists.txt', 'Justfile', 'justfile', 'Jenkinsfile', 'Rakefile', 'Vagrantfile']);

/** The language of each interpreter that a `#!` line names, without the version at the end of its name (`python3.12`, `node20`) */
// @implements FRAG-1
const INTERPRETERS: ReadonlyMap<string, FragmentLanguage> = new Map<string, FragmentLanguage>([
  ['sh', 'shell'], ['bash', 'shell'], ['zsh', 'shell'], ['dash', 'shell'], ['bats', 'shell'],
  ['python', 'python'],
  ['php', 'php'],
  ['node', 'ts'], ['tsx', 'ts'], ['deno', 'ts'], ['bun', 'ts'],
]);

/** Source code: of a fragment language, or of one that is not read (what tells it: `the extension ".rb"`, `the name "Makefile"`, `the interpreter "ruby" of its #! line`) */
// @implements FRAG-1, TRACE-11
export type SourceCode = { language: FragmentLanguage } | { unread: string };

/**
 * Whether a file is source code, and of which language: by its extension or its name, or, for a file without an extension, by the interpreter on its `#!` line
 * (`interpreterOf`). The `#!` line of a file with another extension is not read: a template or a document begins with that of the file it writes or
 * shows. A file without either that may be executed (`executable`, its mode in git) is code too. Undefined when nothing tells code. The content is asked for
 * only when the file has no extension.
 */
// @implements FRAG-1, TRACE-11
export function codeOf(path: string, content: () => string, executable = false): SourceCode | undefined {
  const extension = extname(path);
  const byExtension = EXTENSIONS.get(extension);
  if (byExtension !== undefined) return { language: byExtension };
  if (UNREAD_EXTENSIONS.has(extension)) return { unread: `the extension "${extension}"` };
  const name = basename(path);
  if (UNREAD_NAMES.has(name)) return { unread: `the name "${name}"` };
  const interpreter = extension === '' ? interpreterOf(content()) : undefined;
  if (interpreter === undefined) return extension === '' && executable ? { unread: 'an executable file without an extension and a #! line' } : undefined;
  const language = INTERPRETERS.get(interpreter.replace(/-?\d[\d.]*$/, ''));
  return language === undefined ? { unread: `the interpreter "${interpreter}" of its #! line` } : { language };
}

/** Whether a file whose language is not read (`unread`) is a program, which may use any other file, and no definition of data, template, style or page */
// @implements FINGERPRINT-8
export const isUnreadProgram = (path: string): boolean => UNREAD_PROGRAMS.includes(extname(path)) || !UNREAD_EXTENSIONS.has(extname(path));

/** The fragment language of a file (`codeOf`); undefined when it is no code, or code of a language that is not read */
// @implements FRAG-1
export function detectLanguage(path: string, content: string): FragmentLanguage | undefined {
  const code = codeOf(path, () => content);
  return code !== undefined && 'language' in code ? code.language : undefined;
}

/**
 * The name of the interpreter on the `#!` line of a file (`#!/bin/bash`, `#!/usr/bin/env -S deno run`), of any language; undefined without the line (an attribute of
 * Rust, `#![…]`, is none)
 */
// @implements FRAG-1, TRACE-11
export function interpreterOf(content: string): string | undefined {
  if (!content.startsWith('#!') || /^#!\s*\[/.test(content)) return undefined;
  const end = content.indexOf('\n');
  const words = content.slice(2, end < 0 ? undefined : end).trim().split(/\s+/);
  const interpreter = basename(words[0] ?? '');
  // of env, the first word after its options and variable assignments
  return interpreter === 'env' ? basename(words.slice(1).find((word) => !word.startsWith('-') && !word.includes('=')) ?? '') : interpreter;
}

/** Load what the scanners of `languages` read with (the TypeScript compiler API for `ts`) */
// @implements FRAG-3
export async function prepareFragmentScanners(languages: Iterable<FragmentLanguage>): Promise<void> {
  for (const language of languages) {
    if (language === 'ts') await loadTypeScript();
  }
}

/** The number of lines at the head of a file that may hold the mark of a generated file */
// @implements TRACE-13
const GENERATED_MARK_LINES = 10;

/** True when one of the first 10 lines holds both `generated` and `do not edit`, in any case (`// Code generated by x. DO NOT EDIT.`) */
// @implements TRACE-13
export function hasGeneratedMark(content: string): boolean {
  let start = 0;
  for (let n = 0; n < GENERATED_MARK_LINES && start <= content.length; n++) {
    const end = content.indexOf('\n', start);
    const line = content.slice(start, end < 0 ? undefined : end).toLowerCase();
    if (line.includes('generated') && line.includes('do not edit')) return true;
    if (end < 0) break;
    start = end + 1;
  }
  return false;
}

/**
 * The tag `implements` or `verifies` after an `@` and its list: the rest of its line, up to the next tag. The list holds IDs only,
 * separated by spaces or commas (`A B`, `A, B`, `A,B`); a period at its end ends a sentence. Right after
 * `verifies`, a word in parentheses names the language of the test for the IDs of its list (`verifies(go) A`).
 */
// @implements TRACE-3, TRACE-7, COVER-7
const ANNOTATION = /@(implements|verifies)(?![\w-])(?:(?<=@verifies)\(([^()\s]*)\)(?![^\s,]))?((?:(?!@(?:implements|verifies)(?![\w-]))[^\n])*)/g;
/** A word of a list that is one ID */
// @implements TRACE-3, TRACE-7, COVER-7
const LISTED_ID = new RegExp(`^${SPEC_ID_SOURCE}$`);

// @implements TRACE-3
export type AnnotationTag = 'implements' | 'verifies';

/**
 * An annotation of a comment: its tag, the IDs of its list, the words of its list that are no ID (with the parentheses of `verifies(…)`
 * when they name no language), and the language that `verifies(<language>)` names
 */
// @implements TRACE-3, TRACE-7, COVER-7
export type Annotation = [tag: AnnotationTag, ids: string[], invalid: string[], language: FragmentLanguage | undefined];

/** A fragment and the IDs that the line comments before it name */
// @implements TRACE-3
export interface AnnotatedFragment extends Fragment {
  implements: string[];
  verifies: string[];
  /** The languages that `@verifies(<language>)` names for an ID of `verifies`; an ID that no such annotation names is not in it */
  verifiedIn: Map<string, FragmentLanguage[]>;
}

/** An annotation in a documentation or block comment, where an ID would show in the API documentation: it is not read as an ID */
// @implements TRACE-4
export interface MisplacedAnnotation {
  /** 1-based line of the comment */
  line: number;
  style: 'doc' | 'block';
  tag: AnnotationTag;
  ids: string[];
  /** The name of the fragment that the comment precedes */
  fragment: string;
}

/** An annotation in a line comment whose list holds words that are no ID: they are not read, and the annotation fails */
// @implements TRACE-7
export interface InvalidAnnotation {
  /** 1-based line of the comment */
  line: number;
  tag: AnnotationTag;
  /** The words of the list that are no ID */
  words: string[];
  /** The name of the fragment that the comment precedes */
  fragment: string;
}

// @implements TRACE-3, TRACE-4, TRACE-7, FINGERPRINT-2, FINGERPRINT-6
export interface FileFragments {
  path: string;
  language: FragmentLanguage;
  fragments: AnnotatedFragment[];
  /** Of a test file, the line comments before its first fragment (all of a file without fragments), but those that follow code on their line */
  headComments: LeadingComment[];
  misplacedAnnotations: MisplacedAnnotation[];
  invalidAnnotations: InvalidAnnotation[];
  /** The fingerprint of what the file holds besides its declarations and tests: of a test file without a test, which is one test */
  fileFingerprint: () => string;
  /** The number of the places of its code that are in no fragment and in no `imports` of one: the values of the fragments do not tell a change there */
  unseen: () => number;
}

/**
 * The fragments of one file, the IDs that each names, the annotations that are not in line comments and the annotations of line comments
 * whose lists hold words that are no ID. Undefined when the language of the file is not known (`detectLanguage`). The scanner of the
 * language has to be prepared (`prepareFragmentScanners`). Throws `UnreadableSyntaxError` for a file whose syntax the scanner cannot read.
 */
// @implements TRACE-3, TRACE-4, TRACE-7, FINGERPRINT-2, FINGERPRINT-6
export function scanFile(path: string, content: string, options: { test: boolean }): FileFragments | undefined {
  const language = detectLanguage(path, content);
  if (!language) return undefined;
  // the path tells a scanner how to parse the file (TypeScript: JSX or not), and `verifies` which calls of a test file are tests
  const verifies = (comments: readonly LeadingComment[]): boolean =>
    comments.some((comment) => comment.style === 'line' && annotationsIn(comment).some(([tag]) => tag === 'verifies'));
  const comments: SourceComment[] = [];
  let of!: Pick<FileFragments, 'fileFingerprint' | 'unseen'>;
  const file: ScanOptions['file'] = (fileFingerprint, unseen) => void (of = { fileFingerprint, unseen });
  const scanOptions = { test: options.test, path, verifies, file, ...(options.test ? { comments } : {}) };
  const misplacedAnnotations: MisplacedAnnotation[] = [];
  const invalidAnnotations: InvalidAnnotation[] = [];
  // The line endings are those of a checkout: a reader takes one form, so that they decide neither where a fragment ends nor what its value is
  const fragments = fragmentScanners[language].scan(normalizeLineEndings(content), scanOptions).map((fragment): AnnotatedFragment => {
    const read: Annotation[] = [];
    for (const comment of fragment.leadingComments) {
      for (const annotation of annotationsIn(comment)) {
        const [tag, list, invalid] = annotation;
        if (comment.style === 'line') {
          read.push(annotation);
          if (invalid.length > 0) invalidAnnotations.push({ line: comment.line, tag, words: invalid, fragment: fragment.name });
        } else if (list.length > 0) {
          // a list without an ID is the tag of the documentation (JSDoc `@implements {Shape}`)
          misplacedAnnotations.push({ line: comment.line, style: comment.style, tag, ids: list, fragment: fragment.name });
        }
      }
    }
    return { ...fragment, ...idsOfAnnotations(read) };
  });
  const head = fragments[0]?.line ?? Infinity;
  const headComments = comments.filter((comment) => comment.style === 'line' && !comment.trailing && comment.line < head);
  return { path, language, fragments, headComments, misplacedAnnotations, invalidAnnotations, ...of };
}

/** The IDs that the annotations of line comments name, each once, and the languages that `verifies(<language>)` names for an ID */
// @implements TRACE-3, COVER-7
export function idsOfAnnotations(annotations: Iterable<Annotation>): Pick<AnnotatedFragment, 'implements' | 'verifies' | 'verifiedIn'> {
  const ids: Record<AnnotationTag, string[]> = { implements: [], verifies: [] };
  const verifiedIn = new Map<string, FragmentLanguage[]>();
  for (const [tag, list, , language] of annotations) {
    ids[tag].push(...list.filter((id) => !ids[tag].includes(id)));
    if (language === undefined) continue;
    for (const id of list) {
      const languages = verifiedIn.get(id) ?? [];
      if (!languages.includes(language)) verifiedIn.set(id, [...languages, language]);
    }
  }
  return { ...ids, verifiedIn };
}

/**
 * The annotations of one comment, each with the IDs it lists, the words of its list that are no ID and the language of `@verifies(<language>)`
 * (the text of any comment, also one at the head of a file that has no fragments). Parentheses that name no language (a value of
 * `FragmentLanguage`) are a word that is no ID. An annotation without a word is left out.
 */
// @implements TRACE-3, TRACE-7, COVER-7
export function annotationsIn(comment: LeadingComment): Annotation[] {
  const annotations: Annotation[] = [];
  for (const match of comment.text.matchAll(ANNOTATION)) {
    const named = match[2];
    const language = named !== undefined && Object.hasOwn(fragmentScanners, named) ? (named as FragmentLanguage) : undefined;
    const words = match[3]!.trim().replace(/\.$/, '').split(/[\s,]+/).filter((word) => word !== '');
    const invalid = [...(named !== undefined && language === undefined ? [`(${named})`] : []), ...words.filter((word) => !LISTED_ID.test(word))];
    const ids = words.filter((word) => LISTED_ID.test(word));
    if (ids.length + invalid.length === 0) continue;
    annotations.push([match[1] as AnnotationTag, ids, invalid, language]);
  }
  return annotations;
}
