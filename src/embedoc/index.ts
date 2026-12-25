/**
 * Embeds for embedoc (`speckeeper/embedoc`): a project lists them in the `embeds` of the index of its renderers directory.
 *
 * - `ssot_text`: a text field of an SSOT Instance, `<!--@embedoc:ssot_text id="TX-1" field="statement"-->`.
 * - `test_example`: the lines of a region of a test file, `<!--@embedoc:test_example file="test/example.test.ts" region="basic-usage"-->`.
 *
 * embedoc's `defineEmbed` returns its argument, so the embeds are the definitions themselves and embedoc is needed neither at run time nor for
 * the types (`EmbedDefinition` below).
 */
import path from 'node:path';
import type { InstanceDocument } from 'ssot-contracts';
import { languageOf, readProjectFile } from './files.js';

/**
 * A definition of an embed as embedoc takes it (its `EmbedDefinition`), with the part of the context that the embeds here read. Written here, as
 * the package does not depend on embedoc: an import of its type would be in the declarations of `speckeeper/embedoc`.
 */
// @implements DOCS-1, DOCS-7
export interface EmbedDefinition {
  render(ctx: {
    /** The attributes of the marker */
    params: Record<string, string>;
    /** The path of the document */
    filePath: string;
    markdown: { codeBlock(code: string, language?: string): string };
  }): Promise<{ content: string }>;
}

/** The Instances of each root (the folder of ssot.config.yaml) by ID, read once per process for all the markers of a build */
// @implements DOCS-1
const instancesByRoot = new Map<string, Promise<Map<string, InstanceDocument>>>();

// @implements DOCS-1
function instancesOf(root: string): Promise<Map<string, InstanceDocument>> {
  let instances = instancesByRoot.get(root);
  if (instances === undefined) {
    instances = readInstances(root);
    instancesByRoot.set(root, instances);
    // A root that could not be read is read again by the next marker, which reports the error again.
    instances.catch(() => instancesByRoot.delete(root));
  }
  return instances;
}

// @implements DOCS-1
async function readInstances(root: string): Promise<Map<string, InstanceDocument>> {
  const { directorySource, loadInstances } = await import('ssot-contracts');
  const byId = new Map<string, InstanceDocument>();
  for (const instance of loadInstances(directorySource(root))) {
    const id = (instance.value as Record<string, unknown> | null)?.['id'];
    if (typeof id === 'string') byId.set(id, instance);
  }
  return byId;
}

/**
 * The field `field` of the Instance whose ID is `id`, below `root` (default `.`, relative to the working directory). Without `field`,
 * the text of an explanation (`speckeeper.explanation`) and the statement of any other Instance.
 */
// @implements DOCS-1, DOCS-2
export const ssotText: EmbedDefinition = {
  async render(ctx) {
    const id = ctx.params['id'];
    if (!id) {
      throw new Error(`ssot_text in ${ctx.filePath}: the \`id\` parameter is required`);
    }
    const root = path.resolve(process.cwd(), ctx.params['root'] ?? '.');
    const instance = (await instancesOf(root)).get(id);
    if (instance === undefined) {
      throw new Error(`ssot_text in ${ctx.filePath}: no Instance below ${root} has the ID ${id}`);
    }
    const field = ctx.params['field'] ?? (instance.contract.id === 'speckeeper.explanation' ? 'text' : 'statement');
    const value = (instance.value as Record<string, unknown>)[field];
    if (typeof value !== 'string') {
      throw new Error(`ssot_text in ${ctx.filePath}: the field ${field} of ${id} is ${value === undefined ? 'missing' : 'not a string'}`);
    }
    // A block scalar ends with a line feed; embedoc writes the line feed after the content.
    return { content: value.replace(/\n$/, '') };
  },
};

/** A line `// #region <name>`, `# #region <name>`, `// #endregion` or `# #endregion` */
// @implements DOCS-7
const REGION_MARK = /^\s*(?:\/\/|#)\s*#(region|endregion)\b\s*(.*?)\s*$/;

/**
 * The lines between `#region <region>` and the `#endregion` that closes it, without these two lines. A region may hold other regions;
 * their lines are part of it.
 */
// @implements DOCS-7
function regionLines(content: string, region: string, fail: (problem: string) => Error): string[] {
  const open: boolean[] = [];
  let lines: string[] | undefined;
  let collecting = false;
  for (const line of content.split(/\r?\n/)) {
    const mark = REGION_MARK.exec(line);
    if (mark?.[1] === 'region') {
      const isTarget = mark[2] === region;
      if (isTarget && lines !== undefined) throw fail('the region is declared more than once');
      if (isTarget) {
        lines = [];
        collecting = true;
      } else if (collecting) {
        lines!.push(line);
      }
      open.push(isTarget);
    } else if (mark?.[1] === 'endregion') {
      if (open.pop() === true) collecting = false;
      else if (collecting) lines!.push(line);
    } else if (collecting) {
      lines!.push(line);
    }
  }
  if (lines === undefined) throw fail('the region does not exist');
  if (collecting) throw fail('the region is not closed by #endregion');
  return lines;
}

/** The lines without the indentation that all the lines that are not blank have */
// @implements DOCS-7
function dedent(lines: string[]): string[] {
  let common: string | undefined;
  for (const line of lines) {
    if (line.trim() === '') continue;
    const indent = /^[ \t]*/.exec(line)![0];
    if (common === undefined) common = indent;
    else while (!indent.startsWith(common)) common = common.slice(0, -1);
  }
  return lines.map((line) => (line.trim() === '' ? '' : line.slice(common?.length ?? 0)));
}

/**
 * The lines of the region `region` of the file `file` (relative to the working directory), as a code block of the language of the file
 * without their common indentation; with `fence="none"`, as they are written (a document that a test reads, which may hold code blocks).
 */
// @implements DOCS-7
export const testExample: EmbedDefinition = {
  async render(ctx) {
    const file = ctx.params['file'];
    const region = ctx.params['region'];
    const fence = ctx.params['fence'];
    const fail = (problem: string) => new Error(`test_example in ${ctx.filePath}: ${file}, region ${region}: ${problem}`);
    if (!region) throw fail('the `region` parameter is required');
    if (fence !== undefined && fence !== 'none') throw fail(`fence must be "none" when it is given, not "${fence}"`);
    const lines = regionLines(readProjectFile('test_example', ctx.filePath, file), region, fail);
    if (fence === 'none') return { content: lines.join('\n') };
    const language = languageOf(file!);
    if (language === '') throw fail('the file has no language name for a code block (by its extension)');
    return { content: ctx.markdown.codeBlock(dedent(lines).join('\n'), language) };
  },
};
