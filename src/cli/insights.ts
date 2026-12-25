/**
 * Insights Command
 *
 * Outputs spec relation edges as ExternalInsight JSON for agent-contracts-analyzer.
 */

import { createSpeckeeperInsightProvider } from '../external/insight-provider.js';

// @implements IMPACT-704
export interface InsightsCommandOptions {
  format?: string;
  projectRoot?: string;
  config?: string;
}

// @implements IMPACT-704
export async function insightsCommand(options: InsightsCommandOptions): Promise<void> {
  const projectRoot = options.projectRoot ?? process.cwd();

  try {
    const provider = createSpeckeeperInsightProvider(options.config);
    const insight = await provider.provide({ projectRoot });
    console.log(JSON.stringify(insight));
  } catch (error) {
    console.error('Insights export failed:', error);
    process.exitCode = 1;
  }
}
