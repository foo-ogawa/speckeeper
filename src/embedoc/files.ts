/**
 * The files of the project that an embed reads: the path a marker names, resolved against the working directory of embedoc, and the
 * language name of a code block of that file.
 */
import fs from 'node:fs';
import path from 'node:path';

// @implements DOCS-7, DOCS-10
const LANGUAGES: Record<string, string> = {
  '.ts': 'typescript', '.tsx': 'typescript', '.mts': 'typescript', '.cts': 'typescript',
  '.js': 'javascript', '.jsx': 'javascript', '.mjs': 'javascript', '.cjs': 'javascript',
  '.yaml': 'yaml', '.yml': 'yaml', '.json': 'json', '.md': 'markdown',
  '.sql': 'sql', '.sh': 'bash', '.bash': 'bash', '.bats': 'bash', '.hbs': 'handlebars', '.py': 'python',
  '.rb': 'ruby', '.go': 'go', '.rs': 'rust', '.java': 'java', '.c': 'c', '.cpp': 'cpp',
  '.h': 'c', '.hpp': 'cpp', '.css': 'css', '.scss': 'scss', '.html': 'html', '.xml': 'xml',
  '.php': 'php', '.swift': 'swift',
};

/** The language name of a code block of the file, by its extension; `''` for an extension that has none */
// @implements DOCS-7, DOCS-10
export function languageOf(file: string): string {
  return LANGUAGES[path.extname(file).toLowerCase()] ?? '';
}

/**
 * The content of the file `file` that the marker of the embed `embed` in the document `document` names. Throws when the parameter is
 * missing or the file does not exist, which fails the build of embedoc.
 */
// @implements DOCS-7, DOCS-10
export function readProjectFile(embed: string, document: string, file: string | undefined): string {
  if (!file) {
    throw new Error(`${embed} in ${document}: the \`file\` parameter is required`);
  }
  const resolvedPath = path.resolve(process.cwd(), file);
  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`${embed} in ${document}: referenced file does not exist: ${file}`);
  }
  return fs.readFileSync(resolvedPath, 'utf-8');
}
