/**
 * The text of a Markdown document that no embedoc marker writes: every line outside the blocks from a start marker
 * (`<!--@embedoc:<name> …-->`) to its end marker (`<!--@embedoc:end-->`) that is not a heading, blank or a marker. The text that
 * a document may hold is what an embed writes from the SSOT; whether that text is up to date is `embedoc build` and the diff of the
 * documents, but for the text of `ssot_text`, which `ssot-rules.ts` compares with the SSOT. The blocks themselves, with the embed and the attributes of each start marker (`readEmbeds`), tell the
 * coverage which Instances a document writes.
 *
 * The blocks are read with the rules of embedoc's parser (src/core/parser.ts of embedoc), which this mirrors because embedoc is not
 * a dependency at run time: the markers are read after the front matter; a marker inside a fenced code block is example code, not a
 * marker; a start marker without an end marker starts no block; blocks do not nest (the first end marker after a start marker closes
 * it, and what is between is the content of the block).
 */

/** The delimiters of the comments that hold the markers: embedoc's `comment_style` of the target (`html` for Markdown) */
// @implements DOCS-5
export interface MarkerCommentStyle {
  start: string;
  /** `''` for a line comment, whose marker runs to the end of the line */
  end: string;
}

/** The comment styles that embedoc defines (DEFAULT_COMMENT_STYLES of its parser), by the names that `comment_style` of a target takes */
// @implements DOCS-5
export const EMBEDOC_COMMENT_STYLES: Readonly<Record<string, MarkerCommentStyle>> = {
  html: { start: '<!--', end: '-->' },
  block: { start: '/*', end: '*/' },
  line: { start: '//', end: '' },
  hash: { start: '#', end: '' },
  sql: { start: '--', end: '' },
};

// @implements DOCS-5
export const HTML_COMMENT_STYLE: MarkerCommentStyle = EMBEDOC_COMMENT_STYLES.html!;

// @implements DOCS-3
export interface OutsideText {
  /** 1-based line */
  line: number;
  /** The line as written */
  text: string;
}

/** The length of the front matter at the head of `content` (a YAML block from a line `---` to the next), 0 when it has none */
// @implements DOCS-4, DOCS-5
export function frontMatterLength(content: string): number {
  return /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(content)?.[0].length ?? 0;
}

/** A marker block: its range `[start, end)`, from the first character of the start marker to the last of the end marker, and its embed */
// @implements DOCS-5
export interface EmbedBlock {
  start: number;
  end: number;
  /** The name of the embed of the start marker (`ssot_text` of `<!--@embedoc:ssot_text id="DS-1"-->`) */
  name: string;
  /** The attributes of the start marker (`{ id: 'DS-1' }`), as embedoc's parser reads them */
  attributes: Record<string, string>;
  /** What the embed wrote between the markers, without the line feeds that embedoc puts around it, and with line feeds alone for its line ends */
  text: string;
}

/** The marker blocks of `content` and the lines with text that no marker block holds, each in order */
// @implements DOCS-3, DOCS-5
export function readEmbeds(content: string, style: MarkerCommentStyle = HTML_COMMENT_STYLE): { blocks: EmbedBlock[]; outside: OutsideText[] } {
  const bodyStart = frontMatterLength(content);
  const fences = codeFenceRanges(content, bodyStart);
  const embeds = markerBlocks(content, bodyStart, style, fences);
  const blocks = embeds.map(({ start, end }): [number, number] => [start, end]);

  const outside: OutsideText[] = [];
  let block = 0;
  let fence = 0;
  let offset = 0;
  const lines = content.split('\n');
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!;
    const lineEnd = offset + line.length;
    // The parts of the line that no block covers.
    let text = '';
    let from = offset;
    while (block < blocks.length && blocks[block]![1] <= offset) block++;
    const startCovered = block < blocks.length && blocks[block]![0] <= offset;
    for (let b = block; b < blocks.length && blocks[b]![0] < lineEnd; b++) {
      text += content.slice(from, Math.max(from, blocks[b]![0]));
      from = Math.max(from, blocks[b]![1]);
    }
    if (from < lineEnd) text += content.slice(from, lineEnd);

    while (fence < fences.length && fences[fence]![1] <= offset) fence++;
    const inFence = fence < fences.length && fences[fence]![0] <= offset;
    // A heading may hold a marker block after its first characters (`# <!--@embedoc:…-->…<!--@embedoc:end-->`).
    const heading = !inFence && !startCovered && /^ {0,3}#{1,6}(?:[ \t]|\r?$)/.test(line);
    if (text.trim() !== '' && !heading) outside.push({ line: index + 1, text: line.replace(/\r$/, '') });
    offset = lineEnd + 1;
  }
  return { blocks: embeds, outside };
}

/**
 * The ranges `[start, end)` of the fenced code blocks after `from`: a line of three or more backticks or tildes, indented at most
 * three spaces, opens a block that a line of the same character, at least as long and with nothing else, closes; a block that is not
 * closed runs to the end.
 */
// @implements DOCS-5
function codeFenceRanges(content: string, from: number): [number, number][] {
  const ranges: [number, number][] = [];
  let open: { char: string; length: number; start: number } | null = null;
  let offset = from;
  for (const line of content.slice(from).split('\n')) {
    const next = offset + line.length + 1;
    const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line.replace(/\r$/, ''));
    if (fence) {
      const run = fence[1]!;
      if (open === null) {
        // A backtick fence's info string cannot contain a backtick.
        if (!(run[0] === '`' && fence[2]!.includes('`'))) open = { char: run[0]!, length: run.length, start: offset };
      } else if (run[0] === open.char && run.length >= open.length && fence[2]!.trim() === '') {
        ranges.push([open.start, Math.min(next, content.length)]);
        open = null;
      }
    }
    offset = next;
  }
  if (open !== null) ranges.push([open.start, content.length]);
  return ranges;
}

/** The marker blocks after `from` */
// @implements DOCS-5
function markerBlocks(content: string, from: number, style: MarkerCommentStyle, fences: [number, number][]): EmbedBlock[] {
  const start = escapeRegExp(style.start);
  const end = escapeRegExp(style.end);
  const startPattern = style.end
    ? new RegExp(`${start}\\s*@embedoc:(?!end\\b)(\\w+)\\s*([^]*?)\\s*${end}`, 'g')
    : new RegExp(`${start}\\s*@embedoc:(?!end\\b)(\\w+)\\s*(.*)$`, 'gm');
  const endPattern = style.end
    ? new RegExp(`${start}\\s*@embedoc:end\\s*${end}`, 'g')
    : new RegExp(`${start}\\s*@embedoc:end\\s*$`, 'gm');
  const inFence = (index: number) => {
    // The fence ranges are sorted and do not overlap: the last one that starts at or before the index.
    let low = 0;
    let high = fences.length - 1;
    while (low <= high) {
      const middle = (low + high) >> 1;
      if (fences[middle]![0] <= index) low = middle + 1;
      else high = middle - 1;
    }
    return high >= 0 && index < fences[high]![1];
  };

  // The end markers outside the fences, in order, which a pointer walks once.
  const ends: { index: number; end: number }[] = [];
  endPattern.lastIndex = from;
  for (let match; (match = endPattern.exec(content)) !== null; ) {
    if (!inFence(match.index)) ends.push({ index: match.index, end: match.index + match[0].length });
  }

  const blocks: EmbedBlock[] = [];
  let next = 0;
  startPattern.lastIndex = from;
  for (let match; (match = startPattern.exec(content)) !== null; ) {
    if (inFence(match.index)) continue;
    const afterStart = match.index + match[0].length;
    while (next < ends.length && ends[next]!.index < afterStart) next++;
    if (next === ends.length) continue;
    blocks.push({ start: match.index, end: ends[next]!.end, name: match[1]!, attributes: parseAttributes(match[2]!), text: embedded(content.slice(afterStart, ends[next]!.index)) });
    startPattern.lastIndex = ends[next]!.end;
    next++;
  }
  return blocks;
}

/** The content of a block: embedoc writes a line feed on both sides of it, or none beside markers on one line; an indentation before the end marker is of the marker */
// @implements DOCS-5, DOCS-14
function embedded(between: string): string {
  const text = between.replace(/\r\n/g, '\n').replace(/\n[ \t]+$/, '\n');
  return text.startsWith('\n') ? text.slice(1).replace(/\n$/, '') : text;
}

/** The attributes of a start marker: each `name="value"` or `name='value'` (parseAttributes of embedoc's parser) */
// @implements DOCS-5
function parseAttributes(text: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const match of text.matchAll(/(\w+)=["']([^"']*)["']/g)) attributes[match[1]!] = match[2]!;
  return attributes;
}

// @implements DOCS-5
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
