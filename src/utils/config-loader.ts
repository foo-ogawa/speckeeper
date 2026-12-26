import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse as parseYaml } from 'yaml';
import type { Phase } from '../types/common.js';
import type { SsotSettings } from '../core/ssot-specs.js';
import { configErrors } from './config-settings.js';

// ============================================================================
// Configuration Types
// ============================================================================

// @implements COMMON-104, MODEL-201
export interface SpeckeeperConfig {
  // Project info
  projectName?: string;
  version?: string;
  
  // Source paths
  designDir?: string;
  
  // Output paths
  docsDir: string;
  specsDir: string;
  
  // Global source definitions for spec ID scanning
  sources?: import('../core/config-api.js').SourceConfig[];
  
  // Lint configuration
  lint?: {
    phaseGate?: {
      currentPhase?: Phase;
    };
  };
  
  // Custom model definitions
  models?: unknown[];
  
  /** Read the requirements of ssot.config.yaml as specs for `check` and `impact` */
  ssot?: SsotSettings;

  // Spec data entries (from design/index.ts via mergeSpecs())
  specs?: import('../core/model.js').SpecEntry[];
  
  // Per-target LLM review
  review?: import('../core/config-api.js').SpeckeeperConfigInput['review'];
  
  // Coverage configuration
  coverage?: {
    transitiveRelations?: string[];
    threshold?: number;
  };
}

/** A loaded config, with the folder its relative paths are resolved against */
// @implements CONFIG-2
export type LoadedConfig = SpeckeeperConfig & {
  /** The folder of the config file when it is found by searching; the working directory otherwise */
  rootDir: string;
  /** The absolute path of the config file that was loaded; absent when there is none */
  configFile?: string;
};

// Default configuration
// @implements USABILITY-002
const defaultConfig: SpeckeeperConfig = {
  designDir: 'design',  // Directory for requirements/design TS models
  docsDir: 'docs',
  specsDir: 'specs',
};

// ============================================================================
// Configuration Loading
// ============================================================================

// @implements CONFIG-2, CONFIG-3
const CONFIG_FILES = [
  'speckeeper.config.yaml',
  'speckeeper.config.yml',
  'speckeeper.config.json',
  'speckeeper.config.ts',
  'speckeeper.config.js',
];

/** Names that look like a config and are not read: alone in a folder, one would leave the project with the defaults */
// @implements CONFIG-3
const UNREAD_CONFIG_FILES = ['speckeeper.config.mjs', 'speckeeper.config.cjs'];

// @implements CONFIG-2
export function findConfigFile(startDir: string = process.cwd()): string | null {
  return findUpwards(startDir, CONFIG_FILES);
}

// @implements CONFIG-2
function findUpwards(startDir: string, names: readonly string[]): string | null {
  let currentDir = startDir;
  
  while (currentDir !== dirname(currentDir)) {
    for (const configFile of names) {
      const configPath = resolve(currentDir, configFile);
      if (existsSync(configPath)) {
        return configPath;
      }
    }
    currentDir = dirname(currentDir);
  }
  
  return null;
}

/**
 * Merge a loaded config document over the defaults
 *
 * A config file that does not yield a plain object carries no settings, so it is
 * rejected instead of collapsing into the defaults. So is one with a mistake in
 * its settings, as no command runs on settings that would not be applied as written.
 */
// @implements CONFIG-1, CONFIG-3, USABILITY-002
function mergeOverDefaults(parsed: unknown, resolvedPath: string, rootDir: string): LoadedConfig {
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(
      `Config at ${resolvedPath} must export an object, received ${parsed === null ? 'null' : typeof parsed}`,
    );
  }
  const errors = configErrors(parsed);
  if (errors.length > 0) throw new Error(`The settings are not valid:\n${errors.map((error) => `  - ${error}`).join('\n')}`);

  return { ...defaultConfig, ...(parsed as Partial<SpeckeeperConfig>), rootDir, configFile: resolvedPath };
}

/**
 * Load the project config
 *
 * Returns the built-in defaults only when no config file exists. A config file
 * that exists but cannot be loaded throws, so callers fail instead of reporting
 * success against settings that were never applied. A relative `configPath` is
 * relative to `cwd`.
 *
 * This is where the folder of the project is decided (`rootDir`): the folder of
 * the config file found above `cwd`, and `cwd` itself when `configPath` names the
 * file or there is none.
 */
// @implements CONFIG-2, CONFIG-3
export async function loadConfig(
  configPath?: string,
  cwd: string = process.cwd()
): Promise<LoadedConfig> {
  const resolvedPath = configPath !== undefined ? resolve(cwd, configPath) : findConfigFile(cwd);

  if (!resolvedPath) {
    const unread = findUpwards(cwd, UNREAD_CONFIG_FILES);
    if (unread) throw new Error(`${unread} is not read: name the config ${CONFIG_FILES.slice(0, -1).join(', ')} or ${CONFIG_FILES.at(-1)}`);
    return { ...defaultConfig, rootDir: cwd };
  }

  const rootDir = configPath === undefined ? dirname(resolvedPath) : cwd;
  const ext = resolvedPath.split('.').pop()?.toLowerCase();

  try {
    if (ext === 'yaml' || ext === 'yml') {
      const content = readFileSync(resolvedPath, 'utf-8');
      return mergeOverDefaults(parseYaml(content), resolvedPath, rootDir);
    }

    if (ext === 'json') {
      const content = readFileSync(resolvedPath, 'utf-8');
      return mergeOverDefaults(JSON.parse(content), resolvedPath, rootDir);
    }

    if (ext === 'ts' || ext === 'js') {
      const module = await import(pathToFileURL(resolvedPath).href);
      // An ES module in a .js file of a package without "type": "module" is loaded as CommonJS: its exports are the default export then
      const exported = module.default?.__esModule === true ? module.default : module;
      if (Object.keys(exported).length === 0) throw new Error('It exports nothing: write "export default" before the settings');
      return mergeOverDefaults(exported.default ?? exported, resolvedPath, rootDir);
    }
  } catch (error) {
    throw new Error(
      `Failed to load config from ${resolvedPath}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }

  throw new Error(
    `Unsupported config file extension: ${resolvedPath}. ` +
    `Supported extensions: ${CONFIG_FILES.map(file => file.split('.').pop()).join(', ')}`,
  );
}
