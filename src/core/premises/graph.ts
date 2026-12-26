/**
 * What the code of a project uses, directly and by other code: a graph of its blocks, and the range that is reached from some of them. What a block uses is told by the
 * reader of its language; what follows from it is here once for all languages: the declarations of a name that a string holds, the files of a path that a string
 * holds, what a file does when it is loaded, and the range of what is not decided. A range is never narrowed in silence: what is not decided is every declaration
 * of the name, a file, a folder or all files, and has its place.
 */
import { posix } from 'node:path';
import type { FragmentLanguage } from '../fragments/index.js';
import type { BlockUses, LanguageReader, ProjectBlocks, Undecided, Use, Widened, WrittenPath } from './types.js';

/** The number of all files, which is reached by a place only and leads to nothing: what is behind it is in it */
// @implements FINGERPRINT-8
const ALL = -1;

/** What is used together: the blocks of every class that may be meant are one list for all that call them, so that a list is followed once however many lead to it */
// @implements FINGERPRINT-7
interface Edge {
  to: readonly number[];
  widened?: Widened;
}

/** What is reached from the blocks of a requirement */
// @implements FINGERPRINT-7, FINGERPRINT-8, CONFORM-5
export interface Range {
  /** Each block that is reached, in the order of the blocks, with whether it is there by a widened place only */
  blocks: ReadonlyMap<number, boolean>;
  widened: readonly Widened[];
  undecided: readonly Undecided[];
  /** The shortest way from the block back to a block that the range begins with; without a widened place when there is one */
  way: (block: number) => Step[];
}

/** A step of a way: a block or a file that is loaded, and the place by which the step before it is reached from it when that is widened */
// @implements CONFORM-5
export type Step = ({ block: number } | { file: string }) & { widened?: Widened };

// @implements FINGERPRINT-7, FINGERPRINT-8, CONFORM-5
export class PremiseGraph {
  /** The files by their numbers, which are after those of the blocks: a file as it is loaded */
  // @implements FINGERPRINT-7
  private readonly files: string[];
  // @implements FINGERPRINT-7
  private readonly fileNumbers: ReadonlyMap<string, number>;
  // @implements FINGERPRINT-7
  private readonly edges = new Map<number, Edge[]>();
  // @implements FINGERPRINT-8
  private readonly undecided = new Map<number, Undecided[]>();
  // @implements FINGERPRINT-7
  private readonly named = new Map<string, number[]>();
  // @implements FINGERPRINT-8
  private readonly rests = new Map<string, number>();
  /** The blocks of every declaration of a name, and those of a list of files */
  // @implements FINGERPRINT-7
  private readonly everyOf = new Map<string, readonly number[]>();
  // @implements FINGERPRINT-7
  private readonly insideOf = new WeakMap<readonly string[], readonly number[]>();

  // @implements FINGERPRINT-7
  constructor(private readonly project: ProjectBlocks, private readonly readers: Partial<Record<FragmentLanguage, LanguageReader>>, private readonly inAll: (path: string) => boolean) {
    this.files = [...project.sources.keys()];
    this.fileNumbers = new Map(this.files.map((path, index) => [path, project.blocks.length + index]));
    project.blocks.forEach(({ kind, name, language, path }, index) => {
      if (kind === 'rest') this.rests.set(path, index);
      if (kind !== 'declaration' && kind !== 'method') return;
      for (const each of namesOf(name)) void (this.named.get(`${language} ${each}`)?.push(index) ?? this.named.set(`${language} ${each}`, [index]));
    });
  }

  /** What is reached from the blocks */
  // @implements FINGERPRINT-7, FINGERPRINT-8, CONFORM-5
  rangeOf(starts: readonly number[]): Range {
    this.read(starts);
    const cameFrom = new Map<number, { from?: number; widened?: Widened }>(starts.map((start) => [start, {}]));
    // first without the widened places, and then on from all of that by each of them
    const followed = new Set<readonly number[]>();
    const decided = this.follow([starts], cameFrom, followed, false);
    const levels = this.follow(decided, cameFrom, followed, true);
    const certain = new Set(decided.flat());
    const reached = levels.flat();
    const all = reached.flatMap((from) => this.edges.get(from)!.filter(({ to }) => to[0] === ALL).map(({ widened }) => ({ from, widened: widened! })))[0];

    const blocks = new Map<number, boolean>();
    const { blocks: every } = this.project;
    const isIn = new Set(reached);
    every.forEach(({ path }, index) => {
      if (isIn.has(index)) blocks.set(index, !certain.has(index));
      else if (all !== undefined && this.inAll(path)) blocks.set(index, true);
    });
    return {
      blocks, widened: reached.flatMap((from) => this.edges.get(from)!.flatMap(({ widened }) => widened ?? [])), undecided: reached.flatMap((from) => this.undecided.get(from) ?? []),
      way: (block) => {
        const steps: Step[] = [];
        let from: { from?: number; widened?: Widened } | undefined = cameFrom.get(block) ?? all;
        for (let at: number | undefined = block, by: Widened | undefined; at !== undefined; from = cameFrom.get(at ?? ALL)) {
          steps.push({ ...(at < every.length ? { block: at } : { file: this.files[at - every.length]! }), ...(by === undefined ? {} : { widened: by }) });
          by = from?.widened;
          at = from?.from;
        }
        return steps;
      },
    };
  }

  /** Follows the edges level by level from `levels`, each number once, by the smallest number that leads to it; returns the levels with what was added */
  // @implements FINGERPRINT-7, CONFORM-5
  private follow(levels: readonly (readonly number[])[], cameFrom: Map<number, { from?: number; widened?: Widened }>, followed: Set<readonly number[]>, widening: boolean): number[][] {
    const result: number[][] = [];
    let next: number[] = [];
    for (let depth = 0; depth < levels.length || next.length > 0; depth++) {
      const level = [...(levels[depth] ?? []), ...next].sort((a, b) => a - b);
      result.push(level);
      next = [];
      for (const from of level) {
        for (const { to, widened } of this.edges.get(from)!) {
          if (followed.has(to) || to[0] === ALL || (!widening && widened !== undefined)) continue;
          followed.add(to);
          for (const each of to) {
            if (cameFrom.has(each)) continue;
            cameFrom.set(each, { from, ...(widened === undefined ? {} : { widened }) });
            next.push(each);
          }
        }
      }
    }
    return result;
  }

  /** Reads what is used from the blocks on, each block and each file once however many ranges it is in */
  // @implements FINGERPRINT-7
  private read(starts: readonly number[]): void {
    let next = [...new Set(starts)].filter((start) => !this.edges.has(start));
    const seen = new Set<readonly number[]>();
    while (next.length > 0) {
      const found = next.map((number) => ({ number, ...(number < this.project.blocks.length ? this.ofBlock(number) : this.ofFile(number)) }));
      this.takePaths(found);
      const ahead = new Set<number>();
      for (const { number, uses, file } of found) {
        const edges = uses.flatMap((use) => this.edgesOf(use, file));
        // what is decided first: a block that is reached in both ways from one is there without a widened place
        this.edges.set(number, edges.sort((a, b) => (a.widened === undefined ? 0 : 1) - (b.widened === undefined ? 0 : 1)));
        for (const { to } of edges) {
          if (seen.has(to)) continue;
          seen.add(to);
          for (const each of to) ahead.add(each);
        }
      }
      next = [...ahead].filter((number) => number !== ALL && !this.edges.has(number));
    }
  }

  // @implements FINGERPRINT-7, FINGERPRINT-8
  private ofBlock(number: number): { file: string; uses: Use[]; paths: BlockUses['paths'] } {
    const { path: file, language, kind, isProgram } = this.project.blocks[number]!;
    // what a file of another language uses is not known: it may read any other one
    const anything: Use = { all: true, widened: { to: 'all', by: 'no-reader', line: 1 } };
    if (language === undefined) return { file, uses: isProgram ? [anything] : [], paths: [] };
    const reader = this.readers[language];
    const load: Use = { blocks: [this.fileNumbers.get(file)!] };
    if (kind === 'rest') return { file, uses: [load], paths: [] };
    if (reader === undefined || kind === 'file') return { file, uses: [load, { files: [file] }, anything], paths: [] };
    const { uses, names, paths, undecided } = reader.usesOf(number);
    this.notDecided(number, file, undecided);
    return { file, uses: [load, ...uses, { blocks: names.flatMap((name) => this.named.get(`${language} ${name}`) ?? []) }], paths };
  }

  // @implements FINGERPRINT-8
  private notDecided(number: number, file: string, places: readonly Omit<Undecided, 'file'>[]): void {
    if (places.length > 0) this.undecided.set(number, [...(this.undecided.get(number) ?? []), ...places.map(({ line, what }) => ({ file, line, what }))]);
  }

  // @implements FINGERPRINT-7
  private ofFile(number: number): { file: string; uses: Use[]; paths: BlockUses['paths'] } {
    const file = this.files[number - this.project.blocks.length]!;
    const reader = this.readers[this.project.sources.get(file)!.language];
    if (reader === undefined) return { file, uses: [], paths: [] };
    const { loads, uses, undecided } = reader.loadOf(file);
    this.notDecided(number, file, undecided);
    return { file, uses: [{ blocks: loads.flatMap((path) => this.fileNumbers.get(path) ?? []) }, ...uses], paths: [] };
  }

  // @implements FINGERPRINT-7, FINGERPRINT-8
  private edgesOf({ blocks = [], files = [], name, all, widened }: Use, file: string): Edge[] {
    const language = this.project.sources.get(file)?.language;
    const place = widened === undefined ? {} : { widened: { file, line: widened.line, to: widened.to, by: widened.by } };
    return [all === true ? [ALL] : [], blocks, name === undefined || language === undefined ? [] : this.everyDeclaration(language, name), this.blocksIn(files)].filter((to) => to.length > 0).map((to) => ({ to, ...place }));
  }

  // @implements FINGERPRINT-8
  private everyDeclaration(language: FragmentLanguage, name: string): readonly number[] {
    const key = `${language} ${name}`;
    if (!this.everyOf.has(key)) this.everyOf.set(key, [...new Set([...(this.named.get(key) ?? []), ...(this.readers[language]?.holding(name) ?? [])])]);
    return this.everyOf.get(key)!;
  }

  // @implements FINGERPRINT-7
  private blocksIn(files: readonly string[]): readonly number[] {
    let blocks = this.insideOf.get(files);
    if (blocks === undefined) this.insideOf.set(files, (blocks = files.flatMap((path) => [...(this.project.ofFile.get(path) ?? []), ...(this.rests.has(path) ? [this.rests.get(path)!] : [])])));
    return blocks;
  }

  /**
   * Adds the files of the paths: a file that git tracks, the files below a folder, or all files for a path that the project ignores, which is of a build. Whether an ignored file
   * is there is not looked at, as the value would be another after the build. What is neither is no path: nothing is taken for it, and when it is asked for with a part in a variable it is a
   * place that is not decided.
   */
  // @implements FINGERPRINT-7, FINGERPRINT-8
  private takePaths(found: { number: number; file: string; uses: Use[]; paths: BlockUses['paths'] }[]): void {
    const open: { uses: Use[]; path: string; line: number; taken: { any: boolean } }[] = [];
    const asked: { number: number; file: string; line: number; asks: NonNullable<WrittenPath['asks']>; taken: { any: boolean } }[] = [];
    for (const { number, file, uses, paths } of found) {
      for (const { text, line, folder = posix.dirname(file), asks } of paths) {
        const taken = { any: false };
        if (asks !== undefined) asked.push({ number, file, line, asks, taken });
        for (const path of pathsIn(text, folder)) {
          const files = this.project.tracked.has(path) ? [path] : this.project.below(path);
          if (files.length > 0) uses.push({ files });
          else open.push({ uses, path, line, taken });
          taken.any ||= files.length > 0;
        }
      }
    }
    const ignored = open.length === 0 ? new Set<string>() : this.project.ignored([...new Set(open.map(({ path }) => path))]);
    for (const { uses, path, line, taken } of open) {
      if (!ignored.has(path)) continue;
      uses.push({ all: true, widened: { to: 'all', by: 'build-output', line } });
      taken.any = true;
    }
    for (const { number, file, line, asks, taken } of asked) if (!asks.begins || !taken.any) this.notDecided(number, file, [{ line, what: asks.what }]);
  }
}

/** The names by which a declaration is told: each of a list of variables, and a method by its own name and with that of its owner */
// @implements FINGERPRINT-7
function namesOf(name: string): string[] {
  const own = name.split(', ');
  return own.length > 1 ? own : [...new Set([name, name.slice(Math.max(name.lastIndexOf('.'), name.lastIndexOf(':')) + 1)])];
}

/**
 * The paths that a text may name, each from the root of the project and from the folder of its file: the parts between white space, quotes and `${…}` that hold a `/`, of a pattern the
 * folder before its first sign. One of dots only (`../..`) names nothing: another path is made of it.
 */
// @implements FINGERPRINT-7
function pathsIn(text: string, folder: string): string[] {
  const found = new Set<string>();
  for (const part of text.split(/[\s'"`]+|\$\{[^}]*\}/)) {
    if (!part.includes('/') || part.includes('node_modules')) continue;
    const pattern = part.search(/[*?[{]/);
    const named = (pattern < 0 ? part : part.slice(0, part.lastIndexOf('/', pattern) + 1)).replace(/^\/+/, '');
    if (/^[./]*$/.test(named)) continue;
    for (const from of ['', folder]) {
      const path = posix.join(from, named).replace(/\/+$/, '');
      if (path !== '..' && !path.startsWith('../')) found.add(path);
    }
  }
  return [...found];
}
