/**
 * The embed `ssot_text` of `speckeeper/embedoc` (src/embedoc/index.ts).
 *
 * Test design:
 *  - Question: does `ssot_text` write the named field of the Instance with the ID, the text of an explanation and the statement of
 *    any other Instance without `field`, and fail the build when the ID, the field or a text in the field is missing? Source: the
 *    marker `<!--@embedoc:ssot_text id="…" field="…" root="…"-->`, with `field` defaulting to `text` for `speckeeper.explanation` and
 *    to `statement` otherwise, and `root` to `.`. Method: a project folder with ssot.config.yaml and made-up Instances, rendered
 *    through the definition as embedoc calls it. Criterion: the exact text; for each missing piece an error that names the document
 *    and the ID.
 *  - Question: are the Instances of a root read once for all the markers? Source: as above (the Instances of a root are read once in a
 *    build). Method: the sources that ssot-contracts is given (directorySource) counted while markers of two roots are rendered. Criterion: one reading per root.
 *  - Question: is embedoc not needed at run time? Source: the package does not depend on embedoc. Method: embedoc is replaced by a
 *    module that throws when it is loaded, and the dependencies of package.json are read. Criterion: the embeds render, and embedoc
 *    is no dependency.
 *  - Question: does a new build of embedoc replace the text in the document after the Instance changed? Source: the acceptance criterion
 *    FR-005-02. Method: `embedoc build` runs in a project before and after a change of the statement. Criterion: the document holds the new
 *    text and not the old one.
 *  - Question: does embedoc take the two embeds as its definitions, while the declarations of the package do not import it? Source: as above; a project
 *    without embedoc checks its types with the declarations of the package. Method: a file that gives the embeds to the types of embedoc (a
 *    development dependency) is compiled, beside a definition of another context; the declarations are emitted. Criterion: an error of the
 *    other definition only, and no import of embedoc in the declarations.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ts from 'typescript';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EmbedContext } from 'embedoc';
import { repoRoot } from '../support/ssot-project.ts';

const reads = vi.hoisted(() => ({ roots: [] as string[] }));
vi.mock('embedoc', () => {
  throw new Error('embedoc was loaded at run time');
});
vi.mock('ssot-contracts', async (importOriginal) => {
  const original = await importOriginal<typeof import('ssot-contracts')>();
  return {
    ...original,
    directorySource: (root: string, ...rest: unknown[]) => {
      reads.roots.push(root);
      return (original.directorySource as (...args: unknown[]) => ReturnType<typeof original.directorySource>)(root, ...rest);
    },
  };
});

const { ssotText } = await import('../../src/embedoc/index.ts');

const CONFIG = `contracts: [contracts]
instances:
  - files: [ssot/explanation.yaml]
    contract: speckeeper.explanation@1.0.0
  - files: [ssot/spec.yaml]
    contract: speckeeper.design-item@1.0.0
`;

function project(explanation: string, spec: string): string {
  const root = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-text-'));
  mkdirSync(join(root, 'ssot'));
  // The Contracts that the package ships.
  cpSync(join(repoRoot, 'ssot', 'standard'), join(root, 'contracts'), { recursive: true });
  writeFileSync(join(root, 'ssot.config.yaml'), CONFIG);
  writeFileSync(join(root, 'ssot', 'explanation.yaml'), explanation);
  writeFileSync(join(root, 'ssot', 'spec.yaml'), spec);
  return root;
}

const render = (params: Record<string, string>) =>
  ssotText.render({ params, frontmatter: {}, datasources: {}, markdown: {} as EmbedContext['markdown'], filePath: '/project/docs/orders.md' });

// Made before the tables of the tests, which name it.
const root = project(
  'id: TX-1\ntitle: Placing an order\ntext: |\n  An order is stored\n  when it is placed.\ndescribesTargets: [SP-1]\n',
  'id: SP-1\ntitle: Order storage\nstatement: The order is stored in one transaction.\nrationale: A partial order is never read.\nsatisfiesTargets: [FR-1]\n',
);
afterEach(() => {
  reads.roots.length = 0;
});

// @verifies DOCS-1-01
describe('ssot_text writes a text field of an Instance', () => {
  it('writes the text of an explanation and the statement of a specification without field', async () => {
    expect(await render({ id: 'TX-1', root })).toEqual({ content: 'An order is stored\nwhen it is placed.' });
    expect(await render({ id: 'SP-1', root })).toEqual({ content: 'The order is stored in one transaction.' });
  });

  it.each([
    ['TX-1', 'title', 'Placing an order'],
    ['SP-1', 'title', 'Order storage'],
    ['SP-1', 'rationale', 'A partial order is never read.'],
  ])('writes the field of %s named by field="%s"', async (id, field, text) => {
    expect(await render({ id, field, root })).toEqual({ content: text });
  });

  it('reads the root . from the working directory when root is left out', async () => {
    const cwd = process.cwd();
    process.chdir(root);
    try {
      expect(await render({ id: 'SP-1' })).toEqual({ content: 'The order is stored in one transaction.' });
    } finally {
      process.chdir(cwd);
    }
  });

  it('reads the Instances of a root once for all its markers', async () => {
    const other = project('id: TX-9\ntext: Other.\ndescribesTargets: [SP-9]\n', 'id: SP-9\nstatement: Other spec.\nsatisfiesTargets: [FR-9]\n');
    for (const id of ['TX-9', 'SP-9', 'TX-9']) await render({ id, root: other });

    // root was read by the tests before; this run reads only the new root, once.
    await render({ id: 'TX-1', root });
    expect(reads.roots).toEqual([other]);
  });
});

// @verifies DOCS-2-01
describe('ssot_text fails the build of embedoc', () => {
  it.each([
    [{ root }, /ssot_text in \/project\/docs\/orders\.md: the `id` parameter is required/],
    [{ id: 'TX-404', root }, /ssot_text in \/project\/docs\/orders\.md: no Instance below .* has the ID TX-404/],
    [{ id: 'SP-1', field: 'text', root }, /ssot_text in \/project\/docs\/orders\.md: the field text of SP-1 is missing/],
    [{ id: 'TX-1', field: 'statement', root }, /ssot_text in \/project\/docs\/orders\.md: the field statement of TX-1 is missing/],
    [{ id: 'TX-1', field: 'describesTargets', root }, /ssot_text in \/project\/docs\/orders\.md: the field describesTargets of TX-1 is not a string/],
  ])('for %o', async (params, message) => {
    await expect(render(params as Record<string, string>)).rejects.toThrow(message);
  });
});

// @verifies DOCS-1-01
it('does not depend on embedoc at run time', () => {
  const manifest = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf-8')) as Record<string, Record<string, string> | undefined>;
  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) expect(manifest[field]?.['embedoc']).toBeUndefined();
  // The module was imported above, with embedoc replaced by a module that throws when it is loaded.
  expect(typeof ssotText.render).toBe('function');
});

// @verifies DOCS-1, DOCS-7
it('the embeds are definitions of embedoc, and their declarations do not import it', { timeout: 60_000 }, () => {
  const user = join(repoRoot, 'src', 'user-of-the-embeds.ts');
  const source = `
import type { DefineEmbedFn, EmbedDefinition } from 'embedoc';
import { ssotText, testExample } from './embedoc/index.js';
declare const defineEmbed: DefineEmbedFn;
export const embeds: Record<string, EmbedDefinition> = { ssot_text: ssotText, test_example: testExample };
export const defined = [defineEmbed(ssotText), defineEmbed(testExample)];
export const listed = { ssot_text: ssotText, test_example: testExample };
export const otherContext: EmbedDefinition = { render: async (ctx: { document: string }) => ({ content: ctx.document }) };
`;
  const { options } = ts.parseJsonConfigFileContent(ts.readConfigFile(join(repoRoot, 'tsconfig.json'), ts.sys.readFile).config, ts.sys, repoRoot);
  const host = ts.createCompilerHost(options);
  const { getSourceFile, fileExists } = host;
  host.fileExists = (path) => path === user || fileExists.call(host, path);
  host.getSourceFile = (path, ...rest) => (path === user ? ts.createSourceFile(path, source, ts.ScriptTarget.ES2022) : getSourceFile.call(host, path, ...rest));
  const program = ts.createProgram([user], { ...options, noEmit: false, emitDeclarationOnly: true, allowImportingTsExtensions: false, declarationMap: false }, host);
  const file = program.getSourceFile(user)!;

  // the negative control is the only definition that embedoc does not take
  const failed = [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file), ...program.getDeclarationDiagnostics(file)].map(
    ({ start }) => /const (\w+)/.exec(source.split('\n')[file.getLineAndCharacterOfPosition(start!).line]!)?.[1],
  );
  expect([...new Set(failed)]).toEqual(['otherContext']);

  let declarations = '';
  program.emit(program.getSourceFile(join(repoRoot, 'src', 'embedoc', 'index.ts')), (_path, text) => void (declarations += text), undefined, true);
  expect(declarations).toContain('export declare const ssotText');
  expect(declarations).toContain('export declare const testExample');
  expect(declarations).not.toMatch(/from ['"]embedoc['"]|import\(['"]embedoc['"]\)/);
});

// @verifies FR-005-02
it('embedoc build writes the changed text of an item into the document that names it', { timeout: 60_000 }, () => {
  const spec = (statement: string) => `id: SP-1\nstatement: ${statement}\nsatisfiesTargets: [FR-1]\n`;
  const folder = project('id: TX-1\ntext: Note.\ndescribesTargets: [SP-1]\n', spec('The order is stored.'));
  mkdirSync(join(folder, 'node_modules'));
  symlinkSync(repoRoot, join(folder, 'node_modules', 'speckeeper'));
  symlinkSync(join(repoRoot, 'node_modules', 'embedoc'), join(folder, 'node_modules', 'embedoc'));
  mkdirSync(join(folder, 'embeds'));
  writeFileSync(join(folder, 'package.json'), '{ "type": "module" }\n');
  writeFileSync(join(folder, 'embeds', 'index.ts'), "import { ssotText } from 'speckeeper/embedoc';\nexport const embeds = { ssot_text: ssotText };\n");
  writeFileSync(join(folder, 'embedoc.config.yaml'), 'version: "1.0"\ntargets:\n  - pattern: "./orders.md"\n    comment_style: html\nembeds_dir: ./embeds\n');
  writeFileSync(join(folder, 'orders.md'), '# Orders\n\n<!--@embedoc:ssot_text id="SP-1"-->\n<!--@embedoc:end-->\n');
  const build = () => {
    const { status, stdout, stderr } = spawnSync(join(repoRoot, 'node_modules', '.bin', 'embedoc'), ['build'], { cwd: folder, encoding: 'utf-8' });
    expect(status, stdout + stderr).toBe(0);
    return readFileSync(join(folder, 'orders.md'), 'utf-8');
  };

  expect(build()).toContain('The order is stored.');
  writeFileSync(join(folder, 'ssot', 'spec.yaml'), spec('The order is stored in one transaction.'));
  const document = build();
  expect(document).toContain('The order is stored in one transaction.');
  expect(document).not.toContain('The order is stored.');
});
