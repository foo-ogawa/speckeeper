/**
 * API embeds
 *
 * The description of the API in a document, from the types and the comments of the source: `type_fields` writes the fields of an interface,
 * `module_exports` the exported values of a module.
 */

import path from 'node:path';
import { defineEmbed } from 'embedoc';
import ts from 'typescript';
import { readProjectFile } from '../src/embedoc/files.js';

/** A text on one line, for a cell of a table */
// @implements DOCS-6
const cell = (text: string): string => text.replace(/\s+/g, ' ').trim();

/** `<!--@embedoc:type_fields file="src/core/ssot-specs.ts" type="SsotSettings"-->`: one row for each field of the interface with its comment, in its order */
// @implements DOCS-6
export const typeFields = defineEmbed({
  async render(ctx) {
    const { file, type } = ctx.params;
    const source = ts.createSourceFile(file ?? '', readProjectFile('type_fields', ctx.filePath, file), ts.ScriptTarget.Latest, true);
    const declaration = source.statements.filter(ts.isInterfaceDeclaration).find((statement) => statement.name.text === type);
    if (declaration === undefined) throw new Error(`type_fields in ${ctx.filePath}: ${file} declares no interface ${type}`);
    const rows = declaration.members.filter(ts.isPropertySignature).map((member) => {
      const name = member.name.getText(source);
      const comment = ts.getJSDocCommentsAndTags(member).filter(ts.isJSDoc).map((doc) => ts.getTextOfJSDocComment(doc.comment) ?? '').join(' ');
      return [`\`${name}\`${member.questionToken ? '' : ' (required)'}`, `\`${cell(member.type?.getText(source) ?? 'any')}\``, cell(comment)];
    });
    return { content: ctx.markdown.table(['Field', 'Type', 'Description'], rows) };
  },
});

/** `<!--@embedoc:module_exports file="src/core/dsl/index.ts"-->`: one row for each exported value of the module, with the first sentence of its comment */
// @implements DOCS-6
export const moduleExports = defineEmbed({
  async render(ctx) {
    const { file } = ctx.params;
    readProjectFile('module_exports', ctx.filePath, file);
    const root = path.resolve(process.cwd(), file!);
    const { options } = ts.parseJsonConfigFileContent(ts.readConfigFile('tsconfig.json', ts.sys.readFile).config, ts.sys, process.cwd());
    const program = ts.createProgram([root], options);
    const checker = program.getTypeChecker();
    const values = checker
      .getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(root)!)!)
      .map((symbol) => ({ name: symbol.name, target: symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol }))
      .filter(({ target }) => target.flags & ts.SymbolFlags.Value);
    const rows = values.map(({ name, target }) => {
      const comment = ts.displayPartsToString(target.getDocumentationComment(checker));
      return [`\`${name}\``, cell(comment.split(/(?<=\.)\s+(?=[A-Z])|\n\s*\n/)[0]!)];
    });
    return { content: ctx.markdown.table(['Export', 'Description'], rows) };
  },
});
