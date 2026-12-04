/**
 * speckeeper embeds for embedoc
 * 
 * Exports only. Each feature is defined in individual files.
 */

import { ssotOutput } from './ssot-output.js';
import { codeSnippet } from './file-ref.js';

export const embeds = {
  // Output of `ssot-contracts generate` (ssot/generated/)
  ssot_output: ssotOutput,

  // File reference
  code_snippet: codeSnippet,
};
