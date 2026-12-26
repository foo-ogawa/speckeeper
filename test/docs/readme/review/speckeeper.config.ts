// #region config
// speckeeper.config.ts
import { z } from 'zod';
import { defineConfig, defineReviewOutput, relationsContext } from 'speckeeper';
import design from './design';

export default defineConfig({
  models: design.models,
  specs: design.specs,
  review: {
    adapter: 'claude',
    allowApiKey: false,            // refuse to run on a billed API key (exit 13)
    timeoutSeconds: 600,           // upper limit of one judge call (the default)
    contextProviders: [relationsContext({ depth: 2, relationTypes: ['satisfies', 'refines'] })],
    checks: [{
      id: 'req-verifiability',
      description: 'Each acceptance criterion can be verified',
      select: (registry) => [...registry.models.requirement.keys()].map((id) => ({ id, specIds: [id] })),
      rules: [
        { code: 'AC-VAGUE', severity: 'warning', description: 'A criterion without a number or a decision rule' },
        { code: 'AC-NO-ERROR', severity: 'error', description: 'No criterion for the error or boundary case' },
      ],
      prompt: { file: 'prompts/verifiability.md' },
      output: defineReviewOutput({ findingExtra: { reason: z.string() } }),
      modelClass: 'standard',
    }],
    gate: { stale: 'error', openFindings: 'error', blocking: ['error'], judgeChange: 'ignore' },
  },
});
// #endregion
