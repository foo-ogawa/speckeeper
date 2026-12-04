/**
 * Loads a Leaf module of ssot/leaves into a test. A Leaf declares its methods with `@leaf` decorators that `bc` reads for the signatures only
 * and imports nothing but behavior-contracts, so the module is run here as its run path does: without the decorator and the import.
 */
import { readFileSync } from 'node:fs';
import ts from 'typescript';

export function loadLeafModule(path: string): Record<string, any> {
  const source = readFileSync(path, 'utf8').replace(/^import \{ leaf \} from "behavior-contracts";\n/m, '').replace(/@leaf /g, '');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const loaded = { exports: {} as Record<string, any> };
  new Function('module', 'exports', output)(loaded, loaded.exports);
  return loaded.exports;
}
