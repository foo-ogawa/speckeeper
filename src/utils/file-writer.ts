import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';

// ============================================================================
// File Writing
// ============================================================================

// @implements BUILD-304
export interface WriteResult {
  path: string;
  created: boolean;
  updated: boolean;
  unchanged: boolean;
}

// @implements BUILD-304
export function ensureDir(dirPath: string): void {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
}

// @implements BUILD-304
export function writeFile(filePath: string, content: string): WriteResult {
  const dir = dirname(filePath);
  ensureDir(dir);
  
  const existed = existsSync(filePath);
  let unchanged = false;
  
  if (existed) {
    const existingContent = readFileSync(filePath, 'utf-8');
    unchanged = existingContent === content;
  }
  
  if (!unchanged) {
    writeFileSync(filePath, content, 'utf-8');
  }
  
  return {
    path: filePath,
    created: !existed,
    updated: existed && !unchanged,
    unchanged,
  };
}

// @implements BUILD-304
export function writeJsonFile(filePath: string, data: unknown, indent: number = 2): WriteResult {
  const content = JSON.stringify(data, null, indent) + '\n';
  return writeFile(filePath, content);
}

// ============================================================================
// Batch Writing
// ============================================================================

// @implements BUILD-304
export interface BatchWriteResult {
  results: WriteResult[];
  created: number;
  updated: number;
  unchanged: number;
  total: number;
}

// @implements BUILD-304
export function batchWriteFiles(
  files: Array<{ path: string; content: string }>
): BatchWriteResult {
  const results: WriteResult[] = [];
  
  for (const { path, content } of files) {
    results.push(writeFile(path, content));
  }
  
  return {
    results,
    created: results.filter(r => r.created).length,
    updated: results.filter(r => r.updated).length,
    unchanged: results.filter(r => r.unchanged).length,
    total: results.length,
  };
}

// ============================================================================
// Drift Detection
// ============================================================================

// @implements DRIFT-500
export interface DriftResult {
  file: string;
  hasDrift: boolean;
  expectedHash?: string;
  actualHash?: string;
  missing?: boolean;
}

// @implements DRIFT-500
export function computeHash(content: string): string {
  return createHash('sha256').update(content).digest('hex').slice(0, 16);
}

// @implements DRIFT-500
export function checkFileDrift(
  filePath: string,
  expectedContent: string
): DriftResult {
  const expectedHash = computeHash(expectedContent);
  
  if (!existsSync(filePath)) {
    return {
      file: filePath,
      hasDrift: true,
      expectedHash,
      missing: true,
    };
  }
  
  const actualContent = readFileSync(filePath, 'utf-8');
  const actualHash = computeHash(actualContent);
  
  return {
    file: filePath,
    hasDrift: expectedHash !== actualHash,
    expectedHash,
    actualHash,
  };
}

// @implements DRIFT-500
export function checkBatchDrift(
  files: Array<{ path: string; content: string }>
): DriftResult[] {
  return files.map(({ path, content }) => checkFileDrift(path, content));
}

// ============================================================================
// File Discovery
// ============================================================================

import { globSync } from './glob.js';

// @implements PORTABILITY-004
export async function findFiles(
  pattern: string,
  cwd: string = process.cwd()
): Promise<string[]> {
  return globSync(pattern, { cwd, absolute: true });
}

// @implements PORTABILITY-004
export async function findTypeScriptFiles(
  srcDir: string
): Promise<string[]> {
  return findFiles('**/*.ts', srcDir);
}

// @implements PORTABILITY-004
export async function findDefinitionFiles(
  srcDir: string,
  subDir: string
): Promise<string[]> {
  const pattern = join(srcDir, subDir, '**/*.ts');
  return globSync(pattern, { absolute: true, ignore: ['**/*.d.ts', '**/index.ts'] });
}

// ============================================================================
// Output Helpers
// ============================================================================

// @implements BUILD-300
export function generateDocsPath(
  baseDir: string,
  category: string,
  filename: string
): string {
  return join(baseDir, category, filename);
}

// @implements BUILD-300
export function generateSpecsPath(
  baseDir: string,
  category: string,
  filename: string
): string {
  return join(baseDir, category, filename);
}
