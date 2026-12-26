/**
 * Impact Command
 * 
 * Analyze the impact scope of changes
 */

import chalk from 'chalk';
import { loadConfig, type LoadedConfig } from '../utils/config-loader.js';
import { runGlobalScan } from '../core/global-scanner.js';
import { checkSsotInventory, takesInventory, type SsotInventory } from '../core/ssot-inventory.js';
import { loadSsotSpecs, withSsotSpecs, type SsotSpecs } from '../core/ssot-specs.js';
import {
  buildReferenceGraph,
  traverseReferenceGraph,
  type ReferenceDirection,
  type ReferenceGraph,
} from '../core/model.js';

// ============================================================================
// Types
// ============================================================================

// @implements IMPACT-700
export interface ImpactCommandOptions {
  config?: string;
  depth?: string;
  direction?: string;
  format?: string;
}

// @implements IMPACT-700
export interface ImpactNode {
  id: string;
  type: string;
  depth: number;
  impactType: 'direct' | 'indirect';
}

// @implements IMPACT-700, IMPACT-705
export interface ImpactResult {
  target: string;
  targetType: string;
  impactedNodes: ImpactNode[];
  /** Where annotations, and the lines of the roles of files, name the target and the impacted elements (projects with `ssot`) */
  locations?: { id: string; relation: string; location: string }[];
}

// ============================================================================
// Impact Command
// ============================================================================

// @implements IMPACT-700, IMPACT-705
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
    const graph = buildReferenceGraph(ssot === undefined ? config.specs : withSsotSpecs(config.specs, ssot));
    
    const target = graph.nodes.find(node => node.id === targetId);
    if (!target) {
      console.error(chalk.red(`  Error: Target '${targetId}' not found`));
      process.exitCode = 1;
      return;
    }
    
    console.error(chalk.blue('  Analyzing impact...'));
    const result = analyzeImpact(graph, targetId, target.model, maxDepth, direction);
    
    if (ssot !== undefined) {
      const ids = [targetId, ...result.impactedNodes.map((n) => n.id)];
      const scanned = locationsOf(ids, config, ssot);
      result.locations = takesInventory(config.ssot!)
        ? withFragments(ids, scanned, ssot, await checkSsotInventory(ssot, config.rootDir, config.ssot!, config.configFile))
        : scanned;
    }
    outputImpactResults(result, options);
    
  } catch (error) {
    console.error(chalk.red('Impact analysis failed:'), error);
    process.exitCode = 1;
  }
}

// ============================================================================
// Impact Analysis
// ============================================================================

// @implements IMPACT-700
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

/** The annotation matches of the IDs; a match on an acceptance criterion counts for its requirement */
// @implements IMPACT-705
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

/**
 * The places of the fragments of the inventory that are tied to the IDs — the first line of each block of code and of each test, and the files of
 * `files` and `generated` — before the `scanned` matches of the sources. A test of an acceptance criterion is one of the item that holds it. A
 * match of the sources in a file where a fragment has the same ID and relation is that annotation read a second time, so it is left out.
 */
// @implements IMPACT-705
function withFragments(
  ids: string[],
  scanned: NonNullable<ImpactResult['locations']>,
  ssot: SsotSpecs,
  inventory: SsotInventory,
): NonNullable<ImpactResult['locations']> {
  const { scanned: sources, wholeFiles, generated } = inventory;
  // Without a file that was read, the list says nothing about the code: the errors say why
  if (sources.length + wholeFiles.length + generated.length === 0) for (const { message } of inventory.issues) console.error(chalk.yellow(`  ${message}`));

  const found: { id: string; relation: string; path: string; line: number }[] = [];
  const add = (names: string[], relation: string, path: string, line: number): void => {
    for (const id of new Set(names.map((name) => ssot.criteria.get(name) ?? name))) found.push({ id, relation, path, line });
  };
  for (const { path, test, fragments } of sources) {
    for (const fragment of fragments) {
      if (fragment.kind === 'test') add(fragment.verifies, 'verifiedBy', path, fragment.line);
      else if (!test) add(fragment.implements, 'implements', path, fragment.line);
    }
  }
  for (const file of wholeFiles) add(file.implements, 'implements', file.path, 1);
  for (const file of generated) add(file.items, 'implements', file.path, 1);

  const read = new Set(found.map(({ id, relation, path }) => `${id} ${relation} ${path}`));
  return [
    ...ids.flatMap((id) => found.filter((place) => place.id === id).map(({ relation, path, line }) => ({ id, relation, location: `${path}:${line}` }))),
    ...scanned.filter(({ id, relation, location }) => !read.has(`${id} ${relation} ${location.replace(/:[^:]*$/, '')}`)),
  ];
}

// ============================================================================
// Output
// ============================================================================

// @implements IMPACT-700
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
