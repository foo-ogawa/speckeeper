/**
 * Impact Command
 * 
 * Analyze the impact scope of changes
 */

import chalk from 'chalk';
import { loadConfig, type LoadedConfig } from '../utils/config-loader.js';
import { runGlobalScan } from '../core/global-scanner.js';
import { loadSsotSpecs, type SsotSpecs } from '../core/ssot-specs.js';
import {
  buildReferenceGraph,
  traverseReferenceGraph,
  type ReferenceDirection,
  type ReferenceGraph,
  type Relation,
} from '../core/model.js';

// ============================================================================
// Types
// ============================================================================

export interface ImpactCommandOptions {
  config?: string;
  depth?: string;
  direction?: string;
  format?: string;
}

export interface ImpactNode {
  id: string;
  type: string;
  depth: number;
  impactType: 'direct' | 'indirect';
}

export interface ImpactResult {
  target: string;
  targetType: string;
  impactedNodes: ImpactNode[];
  /** Where annotations name the target and the impacted elements (projects with `ssot`) */
  locations?: { id: string; relation: string; location: string }[];
}

// ============================================================================
// Impact Command
// ============================================================================

export async function impactCommand(targetId: string, options: ImpactCommandOptions): Promise<void> {
  console.error(chalk.blue('speckeeper impact'));
  console.error('');
  
  if (!targetId) {
    console.error(chalk.red('Error: ID is required'));
    console.error(chalk.gray('  Usage: speckeeper impact <id>'));
    process.exitCode = 1;
    return;
  }
  
  const config = await loadConfig(options.config);
  const maxDepth = Number(options.depth ?? 3);
  const direction: ReferenceDirection =
    options.direction === 'upstream' || options.direction === 'downstream' ? options.direction : 'both';
  
  console.error(chalk.gray(`  Target:    ${targetId}`));
  console.error(chalk.gray(`  Depth:     ${maxDepth}`));
  console.error(chalk.gray(`  Direction: ${direction}`));
  console.error('');
  
  try {
    const ssot = config.ssot === undefined ? undefined : await loadSsotSpecs(config.rootDir, config.ssot);
    const graph = buildReferenceGraph(ssot === undefined ? config.specs : withSsotSpecs(config, ssot));
    
    const target = graph.nodes.find(node => node.id === targetId);
    if (!target) {
      console.error(chalk.red(`  Error: Target '${targetId}' not found`));
      process.exitCode = 1;
      return;
    }
    
    console.error(chalk.blue('  Analyzing impact...'));
    const result = analyzeImpact(graph, targetId, target.model, maxDepth, direction);
    
    if (ssot !== undefined) result.locations = locationsOf([targetId, ...result.impactedNodes.map((n) => n.id)], config, ssot);
    outputImpactResults(result, options);
    
  } catch (error) {
    console.error(chalk.red('Impact analysis failed:'), error);
    process.exitCode = 1;
  }
}

// ============================================================================
// Impact Analysis
// ============================================================================

function analyzeImpact(
  graph: ReferenceGraph,
  targetId: string,
  targetType: string,
  maxDepth: number,
  direction: ReferenceDirection,
): ImpactResult {
  const impactedNodes = traverseReferenceGraph(graph, targetId, { depth: maxDepth, direction })
    .map((reached): ImpactNode => ({
      id: reached.id,
      type: reached.model,
      depth: reached.depth,
      impactType: reached.depth === 1 ? 'direct' : 'indirect',
    }));
  
  return {
    target: targetId,
    targetType,
    impactedNodes,
  };
}

/** The specs of the models and the SSOT Instances. An ID that both have is one node with the relations of both. */
function withSsotSpecs(config: LoadedConfig, ssot: SsotSpecs): LoadedConfig['specs'] {
  type Node = { id: string; relations?: Relation[] };
  const added = new Map(ssot.entries.flatMap((entry) => (entry.data as Node[]).map((spec) => [spec.id, spec.relations ?? []] as const)));
  const own = new Set((config.specs ?? []).flatMap((entry) => (entry.data as Node[]).map((spec) => spec.id)));
  return [
    ...(config.specs ?? []).map((entry) => ({
      ...entry,
      data: (entry.data as Node[]).map((spec) =>
        added.has(spec.id) ? { ...spec, relations: [...(spec.relations ?? []), ...added.get(spec.id)!] } : spec,
      ),
    })),
    ...ssot.entries.map((entry) => ({ ...entry, data: (entry.data as Node[]).filter((spec) => !own.has(spec.id)) })),
  ];
}

/** The annotation matches of the IDs; a match on an acceptance criterion counts for its requirement */
function locationsOf(ids: string[], config: LoadedConfig, ssot: SsotSpecs): NonNullable<ImpactResult['locations']> {
  const wanted = new Map<string, string>(ids.map((id) => [id, id]));
  for (const requirement of ssot.requirements) {
    if (wanted.has(requirement.id)) for (const criterion of requirement.criteria) wanted.set(criterion, requirement.id);
  }
  const { matches } = runGlobalScan(config.sources ?? [], [...wanted.keys()], config.rootDir);
  return [...wanted].flatMap(([id, owner]) =>
    (matches.get(id) ?? []).map((match) => ({ id: owner, relation: match.relation, location: match.location })),
  );
}

// ============================================================================
// Output
// ============================================================================

function outputImpactResults(result: ImpactResult, options: ImpactCommandOptions): void {
  console.error('');
  
  if (options.format === 'json') {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  
  if (options.format === 'mermaid') {
    console.log('```mermaid');
    console.log('graph TD');
    console.log(`    ${result.target}[${result.target}]`);
    for (const node of result.impactedNodes) {
      const style = node.impactType === 'direct' ? '-->|direct|' : '-.->|indirect|';
      console.log(`    ${result.target} ${style} ${node.id}[${node.id}]`);
    }
    console.log('```');
    return;
  }
  
  for (const { id, relation, location } of result.locations ?? []) console.log(chalk.gray(`  ${id} ${relation}: ${location}`));

  if (result.impactedNodes.length === 0) {
    console.log(chalk.green('  No impacted elements found'));
    return;
  }
  
  const direct = result.impactedNodes.filter(n => n.impactType === 'direct');
  const indirect = result.impactedNodes.filter(n => n.impactType === 'indirect');
  
  if (direct.length > 0) {
    console.log(chalk.yellow(`  Direct impact (${direct.length}):`));
    for (const node of direct) {
      console.log(chalk.yellow(`    → ${node.id} (${node.type})`));
    }
  }
  
  if (indirect.length > 0) {
    console.log(chalk.gray(`  Indirect impact (${indirect.length}):`));
    for (const node of indirect) {
      console.log(chalk.gray(`    ⤳ ${node.id} (${node.type}, depth: ${node.depth})`));
    }
  }
  
  console.log('');
  console.log(chalk.gray(`  Total: ${result.impactedNodes.length} impacted elements`));
}
