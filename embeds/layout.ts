/**
 * Layout embeds
 *
 * The parts of a document that carry no statement: `thematic_break` writes the rule between two chapters. The texts of the SSOT and the
 * generated sections stay free of it, so that a chapter can be moved or placed into another document without a stray rule.
 */

import { defineEmbed } from 'embedoc';

/** `<!--@embedoc:thematic_break-->`: a horizontal rule */
// @implements DOCS-13
export const thematicBreak = defineEmbed({
  async render() {
    return { content: '---' };
  },
});
