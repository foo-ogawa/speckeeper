/**
 * The text of a Markdown document that no embedoc marker writes: every line outside the blocks from a start marker
 * (`<!--@embedoc:<name> …-->`) to its end marker (`<!--@embedoc:end-->`) that is not a heading, blank or a marker. The text that
 * a document may hold is what an embed writes from the SSOT; whether that text is up to date is `embedoc build` and the diff of the
 * documents, not this check.
 *
 * The blocks are read with the rules of embedoc's parser (src/core/parser.ts of embedoc), which this mirrors because embedoc is not
 * a dependency at run time: the markers are read after the front matter; a marker inside a fenced code block is example code, not a
 * marker; a start marker without an end marker starts no block; blocks do not nest (the first end marker after a start marker closes
 * it, and what is between is the content of the block).
 */

/** The delimiters of the comments that hold the markers: embedoc's `comment_style` of the target (`html` for Markdown) */
export interface MarkerCommentStyle {
  start: string;
  /** `''` for a line comment, whose marker runs to the end of the line */
  end: string;
}

/** The comment styles that embedoc defines (DEFAULT_COMMENT_STYLES of its parser), by the names that `comment_style` of a target takes */
export const EMBEDOC_COMMENT_STYLES: Readonly<Record<string, MarkerCommentStyle>> = {
  html: { start: '<!--', end: '-->' },
  block: { start: '/*', end: '*/' },
  line: { start: '//', end: '' },
  hash: { start: '#', end: '' },
  sql: { start: '--', end: '' },
};

export const HTML_COMMENT_STYLE: MarkerCommentStyle = EMBEDOC_COMMENT_STYLES.html!;

export interface OutsideText {
  /** 1-based line */
  line: number;
  /** The line as written */
  text: string;
}

/** The length of the front matter at the head of `content` (a YAML block from a line `---` to the next), 0 when it has none */
export function frontMatterLength(content: string): number {
  return /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(content)?.[0].length ?? 0;
}

/** The lines of `content` with text that no marker block holds, in order */
export function textOutsideEmbeds(content: string, style: MarkerCommentStyle = HTML_COMMENT_STYLE): OutsideText[] {
  const bodyStart = frontMatterLength(content);
  const fences = codeFenceRanges(content, bodyStart);
  const blocks = markerBlocks(content, bodyStart, style, fences);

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
  return outside;
}

/**
 * The ranges `[start, end)` of the fenced code blocks after `from`: a line of three or more backticks or tildes, indented at most
 * three spaces, opens a block that a line of the same character, at least as long and with nothing else, closes; a block that is not
 * closed runs to the end.
 */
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

/** The ranges `[start, end)` of the marker blocks, from the first character of the start marker to the last of the end marker */
function markerBlocks(content: string, from: number, style: MarkerCommentStyle, fences: [number, number][]): [number, number][] {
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

  const blocks: [number, number][] = [];
  let next = 0;
  startPattern.lastIndex = from;
  for (let match; (match = startPattern.exec(content)) !== null; ) {
    if (inFence(match.index)) continue;
    const afterStart = match.index + match[0].length;
    while (next < ends.length && ends[next]!.index < afterStart) next++;
    if (next === ends.length) continue;
    blocks.push([match.index, ends[next]!.end]);
    startPattern.lastIndex = ends[next]!.end;
    next++;
  }
  return blocks;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
