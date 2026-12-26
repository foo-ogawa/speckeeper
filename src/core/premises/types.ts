/** What the code of a project is made of for the graph of what it uses, and what the reader of a language tells of a block. The graph is the same for every language (graph.ts) */
import type { Fragment, FragmentLanguage, ImportedName } from '../fragments/index.js';

/** How far a range is widened where what is used is not decided */
// @implements FINGERPRINT-8
export type WidenedTo = 'name' | 'file' | 'folder' | 'all';

/**
 * Why a range is widened:
 *  - `receiver-unknown`: a member of a value of no known type, so every declaration of the name; `member-unknown`: a member whose name is made;
 *  - `escapes`: an instance that is given to code outside the project, or to a value without a type; `namespace-value`: a module that is used as a value;
 *  - `import-unknown`: a module whose name is made; `import-missing`: a module that is not found; `build-output`: a path that .gitignore of the project ignores;
 *  - `evaluated`: a text that is run as code; `global`: a function that is put in a global or in what an import gives;
 *  - `no-reader`: a file of a language whose uses are not read.
 */
// @implements FINGERPRINT-8
export type WidenedBy =
  | 'receiver-unknown' | 'member-unknown' | 'escapes' | 'namespace-value' | 'import-unknown' | 'import-missing' | 'build-output' | 'evaluated' | 'global' | 'no-reader';

/** A place that is not decided, with the range that is taken for it */
// @implements FINGERPRINT-8
export interface Widened {
  file: string;
  line: number;
  to: WidenedTo;
  by: WidenedBy;
}

/** A place that is not decided and not widened: a path that is read, or the command of a process, that is in a variable */
// @implements FINGERPRINT-8
export interface Undecided {
  file: string;
  line: number;
  what: 'read' | 'call' | 'process';
}

/** A fragment, a file that is no code, or what a file of code holds besides its declarations (`rest`), by its number in `ProjectBlocks.blocks` */
// @implements FINGERPRINT-7
export interface Block {
  path: string;
  line: number;
  name: string;
  kind: Fragment['kind'] | 'file' | 'rest';
  /** The offsets of a fragment in the text of its file */
  start: number;
  end: number;
  /** Undefined for a file that is no code, or of a language that is not read into fragments */
  language?: FragmentLanguage;
  /** A program in a language that is not read into fragments: what it uses is not known */
  isProgram?: true;
  fingerprint: () => string;
  imports: () => ImportedName[];
}

/** The code of a project as blocks, and its other files */
// @implements FINGERPRINT-7
export interface ProjectBlocks {
  /** The real path of the folder of the project */
  rootDir: string;
  /** In the order of their files and their places */
  blocks: readonly Block[];
  /** The numbers of the blocks of each file, but of `rest` */
  ofFile: ReadonlyMap<string, readonly number[]>;
  /** The files of code with their language and their text */
  sources: ReadonlyMap<string, { language: FragmentLanguage; content: string }>;
  tracked: ReadonlySet<string>;
  /** The files below a folder, without those that the range of all files leaves out */
  below: (folder: string) => readonly string[];
  /** Which of the paths, that may not be there, `.gitignore` of the project ignores */
  ignored: (paths: readonly string[]) => ReadonlySet<string>;
}

/** Something that a block uses: blocks, whole files, every declaration of a name, or all of the project */
// @implements FINGERPRINT-7, FINGERPRINT-8
export interface Use {
  blocks?: readonly number[];
  files?: readonly string[];
  name?: string;
  all?: true;
  /** The place, when this is a range for what is not decided. It is none when the range is empty: a name that is declared nowhere widens nothing */
  widened?: { to: WidenedTo; by: WidenedBy; line: number };
}

/**
 * A text that may hold a path. The graph looks for its files, and what is asked for and not found is a place that is not decided: only the graph knows whether a file was found, so
 * that no reader says of a path that it is known
 */
// @implements FINGERPRINT-7, FINGERPRINT-8
export interface WrittenPath {
  text: string;
  line: number;
  folder?: string;
  /** What reads the path, when a part of it is in a variable: a place that is not decided when `begins` is not known, and else when no file and no folder is found by the rest */
  asks?: { what: Undecided['what']; begins: boolean };
}

// @implements FINGERPRINT-7, FINGERPRINT-8
export interface BlockUses {
  uses: Use[];
  /** The strings of the block that may be the name of a declaration */
  names: string[];
  /** The texts of the block that may hold a path, each with the folder that it is read from besides the root: that of its file, or of the one that a constant in it is of */
  paths: WrittenPath[];
  undecided: { line: number; what: Undecided['what'] }[];
}

/** What is run or read when a file is loaded */
// @implements FINGERPRINT-7
export interface LoadUses {
  /** The files that it loads in turn */
  loads: string[];
  uses: Use[];
  /** The imports of files outside the project, of which no value tells a change */
  undecided: { line: number; what: Undecided['what'] }[];
}

/** What a language tells. All that is not decided has to be in `widened` of a use or in `undecided`: a reader that drops it narrows the range in silence */
// @implements FINGERPRINT-7
export interface LanguageReader {
  usesOf: (block: number) => BlockUses;
  loadOf: (path: string) => LoadUses;
  /** The blocks that hold a member of the name and are no declaration of it */
  holding: (name: string) => readonly number[];
}

/** What cannot be told of the project before it is as a check needs it */
// @implements FINGERPRINT-8
export class PremiseError extends Error {}
