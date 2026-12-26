/**
 * speckeeper embeds for embedoc
 * 
 * Exports only. Each feature is defined in individual files.
 */

import { ssotText, testExample } from '../src/embedoc/index.js';
import { moduleExports, typeFields } from './api-table.js';
import { commandExitCodes, commandTable } from './command-table.js';
import { thematicBreak } from './layout.js';
import { ssotOutput } from './ssot-output.js';
import { codeSnippet } from './file-ref.js';

// @implements DOCS-1, DOCS-6, DOCS-7, DOCS-9, DOCS-10, DOCS-11, DOCS-13
export const embeds = {
  // Output of `ssot-contracts generate` (ssot/generated/)
  ssot_output: ssotOutput,

  // File reference
  code_snippet: codeSnippet,

  // Text of an SSOT Instance, and a region of a test file (the embeds that the package provides)
  ssot_text: ssotText,
  test_example: testExample,

  // The commands of the CLI, from their specifications
  command_table: commandTable,
  command_exit_codes: commandExitCodes,

  // The API, from the types and the comments of the source
  type_fields: typeFields,
  module_exports: moduleExports,

  // The rule between two chapters
  thematic_break: thematicBreak,
};
