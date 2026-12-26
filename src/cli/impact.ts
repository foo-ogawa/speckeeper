/**
 * Impact Command
 * 
 * Analyze the impact scope of changes
 */

import chalk from 'chalk';
import { existsSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { loadConfig, type LoadedConfig } from '../utils/config-loader.js';
import { withStdoutOnStderr } from '../utils/stdout.js';
import { toPosixPath } from '../core/paths.js';
import { requirePaths, runGlobalScan } from '../core/global-scanner.js';
import { checkSsotInventory, takesInventory, type SsotInventory } from '../core/ssot-inventory.js';
import { codeAt, testsNamed, type CodeMatch } from '../core/ssot-lookup.js';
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

// @implements IMPACT-700, IMPACT-705, IMPACT-706
export interface ImpactResult {
  /** An ID, a place in the code (`<file>:<line>`) or the name of a test, as it was asked for */
  target: string;
  /** The model of the ID, or `code` or `test` */
  targetType: string;
  impactedNodes: ImpactNode[];
  /** Where annotations, and the lines of the roles of files, name the target and the impacted elements (projects with `ssot`) */
  locations?: { id: string; relation: string; location: string }[];
  /** The blocks of code at the place, or the tests of the name, with the requirements that they are tied to; absent for an ID */
  matches?: CodeMatch[];
}

// ============================================================================
// Impact Command
// ============================================================================

// @implements IMPACT-700, IMPACT-705, IMPACT-706
export async function impactCommand(targetId: string, options: ImpactCommandOptions): Promise<void> {
  console.error(chalk.blue('speckeeper impact'));
  console.error('');
  
  if (!targetId) {
    console.error(chalk.red('Error: ID is required'));
    console.error(chalk.gray('  Usage: speckeeper impact <id>'));
    process.exitCode = 1;
    return;
  }
  
  // With --format json, what the code of the project writes (its config, its scanners) is not in the document
  const own = options.format === 'json' ? withStdoutOnStderr : <T>(work: () => Promise<T>): Promise<T> => work();
  const config = await own(() => loadConfig(options.config));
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
      // An ID comes first, so an ID gives what it gave; a place in the code and the name of a test are asked for only when no spec has the ID
      const found = ssot !== undefined && takesInventory(config.ssot!) ? await matchesOf(targetId, config, ssot) : { matches: [] };
      if (found.matches.length === 0) {
        console.error(chalk.red(`  Error: Target '${targetId}' not found`));
        if ('reason' in found) console.error(chalk.red(`  ${found.reason}`));
        process.exitCode = 1;
        return;
      }
      console.error(chalk.blue('  Analyzing impact...'));
      outputImpactResults({ ...analyzeCode(graph, targetId, found.matches, ssot!, maxDepth, direction), matches: found.matches }, options);
      return;
    }
    
    console.error(chalk.blue('  Analyzing impact...'));
    const result = analyzeImpact(graph, targetId, target.model, maxDepth, direction);
    
    if (ssot !== undefined) {
      const ids = [targetId, ...result.impactedNodes.map((n) => n.id)];
      const scanned = await own(async () => locationsOf(ids, config, ssot));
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

/** A place in the code: a file and a line */
// @implements IMPACT-706
const PLACE = /^(.+):(\d+)$/;

/**
 * The blocks of code at the place `<file>:<line>`, or the tests of the name, or the reason why there is none. The file is relative to the current
 * directory, as the paths of the command line are, or to the root of the project, as the outputs of the commands write it.
 */
// @implements IMPACT-706
async function matchesOf(target: string, config: LoadedConfig, ssot: SsotSpecs): Promise<{ matches: CodeMatch[]; reason?: string }> {
  const inventory = await checkSsotInventory(ssot, config.rootDir, config.ssot!, config.configFile);
  const place = PLACE.exec(target);
  const named = testsNamed(ssot, inventory, target);
  if (place === null) {
    return { matches: named, reason: 'No spec has it as its ID, and no test as its name (its outermost title, or its function; <file>:<line> gives the test at a line)' };
  }
  const file = place[1]!;
  const line = Number(place[2]);
  const paths = [...new Set([toPosixPath(relative(config.rootDir, resolve(file))), toPosixPath(relative('.', file))])];
  const at = paths.map((path) => ({ path, ...codeAt(ssot, inventory, config.rootDir, path, line) })).find((each) => each.file);
  if (at !== undefined && at.matches.length > 0) return { matches: at.matches };
  if (named.length > 0) return { matches: named };
  if (at !== undefined) return { matches: [], reason: `Line ${line} of ${at.path} is in no block of code (an import, a blank line, a comment that leads none) or after its end` };
  const errors = inventory.issues.filter(({ message }) => paths.some((path) => message.includes(`(${path}:`))).map(({ message }) => message);
  const there = paths.find((path) => existsSync(resolve(config.rootDir, path)));
  if (there === undefined) return { matches: [], reason: `There is no file ${file}` };
  return { matches: [], reason: errors[0] ?? `check reads no code in ${there}: it is in no glob of fragments, testSupport, files or generated of ssot` };
}

/** The elements that the items of the blocks are, and those that they reach: the blocks are the start, one step before their items */
// @implements IMPACT-706
function analyzeCode(graph: ReferenceGraph, target: string, matches: CodeMatch[], ssot: SsotSpecs, maxDepth: number, direction: ReferenceDirection): ImpactResult {
  const items = [...new Set(matches.flatMap((match) => match.items.map((item) => ssot.criteria.get(item) ?? item)))];
  const test = matches.every((match) => match.relation === 'verifiedBy');
  const start = { id: target, model: test ? 'test' : 'code' };
  const edges = items.map((to) => ({ from: target, to, type: test ? 'verifies' : 'implements' }));
  return analyzeImpact({ nodes: [...graph.nodes, start], edges: [...graph.edges, ...edges] }, target, start.model, maxDepth, direction);
}

/** The annotation matches of the IDs; a match on an acceptance criterion counts for its requirement */
// @implements IMPACT-705
function locationsOf(ids: string[], config: LoadedConfig, ssot: SsotSpecs): NonNullable<ImpactResult['locations']> {
  const wanted = new Map<string, string>(ids.map((id) => [id, id]));
  for (const requirement of ssot.requirements) {
    if (wanted.has(requirement.id)) for (const criterion of requirement.criteria) wanted.set(criterion, requirement.id);
  }
  requirePaths(config.sources ?? []);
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

// @implements IMPACT-700, IMPACT-706
function outputImpactResults(result: ImpactResult, options: ImpactCommandOptions): void {
  console.error('');
  
  if (options.format === 'json') {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  
  if (options.format === 'mermaid') {
    console.log('```mermaid');
    console.log('graph TD');
    // a place and a title are no ID of a node
    const target = result.matches === undefined ? result.target : 'target';
    console.log(`    ${target}[${result.matches === undefined ? target : `"${result.target.replace(/"/g, '#quot;')}"`}]`);
    for (const node of result.impactedNodes) {
      const style = node.impactType === 'direct' ? '-->|direct|' : '-.->|indirect|';
      console.log(`    ${target} ${style} ${node.id}[${node.id}]`);
    }
    console.log('```');
    return;
  }
  
  for (const { path, line, name, kind, relation, items, requirements } of result.matches ?? []) {
    console.log(chalk.gray(`  ${path}:${line} ${name} (${kind}) ${relation}: ${items.join(', ') || 'no ID'}`));
    const listed = requirements.map(({ id, via }) => (via.includes(id) ? id : `${id} (${via.join(', ')})`)).join(', ');
    console.log(`  Requirements: ${listed || 'none'}`);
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
