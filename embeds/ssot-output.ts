/**
 * ssot-contracts Output Embed
 *
 * Writes a file that `ssot-contracts generate` produced from the design data (ssot/generated/)
 * into the marker section of a document. The Renderer Contracts and templates in ssot/renderers/
 * own the output; this embed only places it, so the document and the generated file cannot differ.
 */

import { defineEmbed } from 'embedoc';
import fs from 'node:fs';
import path from 'node:path';

// @implements DOCS-9
export const ssotOutput = defineEmbed({
  async render(ctx) {
    const filePath = ctx.params['file'];
    if (!filePath) {
      throw new Error(`ssot_output in ${ctx.filePath}: the \`file\` parameter is required`);
    }

    const resolvedPath = path.resolve(process.cwd(), filePath);
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`ssot_output in ${ctx.filePath}: referenced file does not exist: ${filePath} (run \`ssot-contracts generate\`)`);
    }

    // The generated file ends its last line with a line feed; embedoc writes the line feed after the content.
    return { content: fs.readFileSync(resolvedPath, 'utf-8').replace(/\n$/, '') };
  },
});
