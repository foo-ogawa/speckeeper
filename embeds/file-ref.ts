/**
 * File Reference Embed
 * 
 * Extracts and displays code snippets from specified files.
 */

import { defineEmbed } from 'embedoc';
import { languageOf, readProjectFile } from '../src/embedoc/files.js';

// @implements DOCS-10
export const codeSnippet = defineEmbed({
  async render(ctx) {
    const filePath = ctx.params['file'];
    const startLine = parseInt(ctx.params['start'] || '1', 10);
    const endLine = ctx.params['end'] ? parseInt(ctx.params['end'], 10) : undefined;
    const lang = ctx.params['lang'] || languageOf(filePath || '');
    const title = ctx.params['title'];
    const noSource = ctx.params['no_source'] === 'true';

    const content = readProjectFile('code_snippet', ctx.filePath, filePath);
    const lines = content.split('\n');
    const start = Math.max(1, startLine) - 1;
    const end = endLine ? Math.min(endLine, lines.length) : lines.length;
    const snippet = lines.slice(start, end).join('\n');
    const codeBlock = ctx.markdown.codeBlock(snippet, lang);

    const parts: string[] = [];
    if (title) parts.push(`**${title}**\n`);
    parts.push(codeBlock);
    
    if (!noSource) {
      const lineRange = endLine 
        ? `${startLine}-${end}` 
        : startLine > 1 
          ? `${startLine}-${lines.length}` 
          : 'full';
      parts.push(`\n📄 Source: \`${filePath}\` (lines ${lineRange})`);
    }

    return { content: parts.join('\n') };
  },
});

// @implements DOCS-10
console.log('File reference embed loaded');
