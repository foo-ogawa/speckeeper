/**
 * The shared vocabulary that the package entry exports for the schemas of models (src/types/common.ts).
 *
 * Test design:
 *  - Question: can a model of a user take the priority and the link into its schema, and do they accept the declared values only? Source: the
 *    design item COMPATIBILITY-010. Method: a schema built from the exports of the entry. Criterion: the values that pass, and the field of each
 *    value that fails.
 *  - Question: does the entry export the types of the priority, the link and the result of a validation? Method: the TypeScript compiler
 *    reads a source of a user that imports them. Criterion: no error for the declared values, and an error for each value outside them.
 */
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { LinkSchema, PrioritySchema } from '../../src/index.js';

const repoRoot = join(import.meta.dirname, '..', '..');

// @verifies COMPATIBILITY-010
describe('the shared vocabulary of the package entry', () => {
  const schema = z.object({ priority: PrioritySchema, links: z.array(LinkSchema) });
  const link = { type: 'usecase', id: 'UC-001' };
  const failing = (value: unknown) => schema.safeParse(value).error?.issues.map((issue) => issue.path.join('.'));

  it('is taken into the schema of a model and accepts the declared values only', () => {
    for (const priority of ['must', 'should', 'could', 'wont']) {
      const spec = { priority, links: [link, { ...link, label: 'Place an order' }] };
      expect(schema.parse(spec)).toEqual(spec);
    }
    expect(failing({ priority: 'high', links: [] })).toEqual(['priority']);
    expect(failing({ priority: 'must', links: [{ ...link, type: 'ticket' }, { type: 'usecase' }] })).toEqual(['links.0.type', 'links.1.id']);
  });

  it('is exported as types, with the result of a validation', { timeout: 60_000 }, () => {
    const user = join(repoRoot, 'src', 'user-of-the-entry.ts');
    const source = `
import type { Link, Priority, Severity, ValidationError, ValidationResult } from './index.js';
export const priority: Priority = 'wont';
export const link: Link = { type: 'external', id: 'X-1', label: 'x' };
export const severity: Severity = 'info';
export const error: ValidationError = { severity: 'error', code: 'C-1', message: 'm', id: 'FR-001', suggestions: ['s'] };
export const result: ValidationResult = { valid: false, errors: [error], warnings: [] };
export const otherPriority: Priority = 'high';
export const otherLink: Link = { type: 'ticket', id: 'X-1' };
export const otherSeverity: Severity = 'fatal';
export const noCode: ValidationError = { severity: 'error', message: 'm' };
`;
    const { options } = ts.parseJsonConfigFileContent(ts.readConfigFile(join(repoRoot, 'tsconfig.json'), ts.sys.readFile).config, ts.sys, repoRoot);
    const host = ts.createCompilerHost(options);
    const { getSourceFile, fileExists } = host;
    host.fileExists = (path) => path === user || fileExists.call(host, path);
    host.getSourceFile = (path, ...rest) => (path === user ? ts.createSourceFile(path, source, ts.ScriptTarget.ES2022) : getSourceFile.call(host, path, ...rest));
    const program = ts.createProgram([user], options, host);
    const file = program.getSourceFile(user)!;

    const failed = [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)].map(
      ({ start }) => /const (\w+)/.exec(source.split('\n')[file.getLineAndCharacterOfPosition(start!).line]!)?.[1],
    );
    expect([...new Set(failed)]).toEqual(['otherPriority', 'otherLink', 'otherSeverity', 'noCode']);
  });
});
