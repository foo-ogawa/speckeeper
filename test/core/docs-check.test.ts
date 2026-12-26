/**
 * The text of a Markdown document outside the embedoc marker blocks (src/core/docs-check.ts).
 *
 * Test design:
 *  - Question: does the check return, with its line number, every line that holds text outside the marker blocks, and none of the
 *    headings, the blank lines and the lines inside a block (the markers included)? Source: the SSOT check of the documents: the text
 *    of a document outside the embedoc markers fails, headings and blank lines may stand there; the code blocks are written by an
 *    embed too. Method: documents written for each rule, given to the function. Criterion: exactly the listed lines.
 *  - Question: are the markers read as embedoc reads them, so that a document the check passes is one that embedoc writes whole?
 *    Source: the parser of embedoc (a start marker without an end marker starts no block; blocks do not nest; a marker in a fenced
 *    code block is no marker; the markers are read after the front matter; the comment style of the target gives the delimiters).
 *    Method: a negative control per rule, in which the text after the broken marker would pass if the rule were not applied.
 *    Criterion: the lines that embedoc does not write are returned.
 */
import { describe, expect, it } from 'vitest';
import { readEmbeds } from '../../src/core/docs-check.ts';

const lines = (document: string) => readEmbeds(document).outside.map(({ line, text }) => `${line}: ${text}`);

// @verifies DOCS-5-01
describe('the text outside the marker blocks', () => {
  it('passes a document of headings, blank lines and marker blocks', () => {
    const document = [
      '# Orders',
      '',
      '<!--@embedoc:ssot_text id="TX-1"-->',
      'The order is stored.',
      '<!--@embedoc:end-->',
      '',
      '## Example',
      '   ### Indented heading',
      '<!--@embedoc:test_example file="test/example.test.ts" region="basic"-->',
      '```typescript',
      'place(order);',
      '```',
      '<!--@embedoc:end-->',
      '',
    ].join('\n');

    expect(lines(document)).toEqual([]);
  });

  it('returns the lines of text outside the blocks with their line numbers', () => {
    const document = [
      '# Orders',
      'Written by hand.',
      '<!--@embedoc:ssot_text id="TX-1"-->',
      'The order is stored.',
      '<!--@embedoc:end-->',
      '',
      '- a list item',
      '#hashtag is no heading',
    ].join('\n');

    expect(lines(document)).toEqual(['2: Written by hand.', '7: - a list item', '8: #hashtag is no heading']);
  });

  it('returns a code block outside the blocks, with the headings and the markers in it', () => {
    const document = ['# Setup', '```sh', '# install', '<!--@embedoc:ssot_text id="TX-1"-->', 'npm i', '<!--@embedoc:end-->', '```'].join('\n');

    // The marker in the code block is example code, as embedoc reads it: all the lines of the code block are text.
    expect(lines(document)).toEqual([
      '2: ```sh',
      '3: # install',
      '4: <!--@embedoc:ssot_text id="TX-1"-->',
      '5: npm i',
      '6: <!--@embedoc:end-->',
      '7: ```',
    ]);
  });

  it('returns the text on the line of a marker outside it, and not the heading that holds a block', () => {
    const document = [
      'Intro <!--@embedoc:ssot_text id="TX-1"-->',
      'body',
      '<!--@embedoc:end--> outro',
      '# <!--@embedoc:ssot_text id="TX-2" field="title"-->Title<!--@embedoc:end-->',
      '| <!--@embedoc:ssot_text id="TX-3"-->cell<!--@embedoc:end--> |',
    ].join('\n');

    expect(lines(document)).toEqual([
      '1: Intro <!--@embedoc:ssot_text id="TX-1"-->',
      '3: <!--@embedoc:end--> outro',
      '5: | <!--@embedoc:ssot_text id="TX-3"-->cell<!--@embedoc:end--> |',
    ]);
  });

  it('returns the lines after a start marker that is never closed', () => {
    const document = ['# Orders', '<!--@embedoc:ssot_text id="TX-1"-->', 'The order is stored.', '', '## Next'].join('\n');

    // Without an end marker embedoc writes nothing: the marker and the text after it are text of the document.
    expect(lines(document)).toEqual(['2: <!--@embedoc:ssot_text id="TX-1"-->', '3: The order is stored.']);
  });

  it('closes a block at its first end marker, so that the text after a nested block is outside', () => {
    const document = [
      '<!--@embedoc:ssot_text id="TX-1"-->',
      '<!--@embedoc:ssot_text id="TX-2"-->',
      'inner',
      '<!--@embedoc:end-->',
      'Written by hand.',
      '<!--@embedoc:end-->',
    ].join('\n');

    expect(lines(document)).toEqual(['5: Written by hand.', '6: <!--@embedoc:end-->']);
  });

  it('reads the markers after the front matter and returns the front matter as text', () => {
    const document = ['---', 'title: <!--@embedoc:ssot_text id="TX-1"-->', '---', 'x <!--@embedoc:end-->', ''].join('\n');

    // The start marker in the front matter is no marker: the end marker after it closes nothing.
    expect(lines(document)).toEqual(['1: ---', '2: title: <!--@embedoc:ssot_text id="TX-1"-->', '3: ---', '4: x <!--@embedoc:end-->']);
  });

  it('reads the markers of the comment style of the target', () => {
    const document = ['// @embedoc:ssot_text id="TX-1"', 'The order is stored.', '// @embedoc:end', 'Written by hand.', '<!--@embedoc:end-->'].join('\n');

    expect(readEmbeds(document, { start: '//', end: '' }).outside.map(({ line }) => line)).toEqual([4, 5]);
    // The same document with the HTML markers of Markdown has no block.
    expect(lines(document)).toHaveLength(5);
  });

  it('keeps the line numbers of a document with CRLF line endings', () => {
    const document = '# Orders\r\n\r\n<!--@embedoc:ssot_text id="TX-1"-->\r\nbody\r\n<!--@embedoc:end-->\r\nWritten by hand.\r\n';

    expect(lines(document)).toEqual(['6: Written by hand.']);
  });
});
