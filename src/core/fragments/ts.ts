/**
 * The fragments of a TypeScript or JavaScript file, read with the TypeScript compiler API: the outermost statements of the source file and the
 * members of its outermost classes.
 *
 * `typescript` is loaded at run time (`loadTypeScript`), so that a project without TypeScript or JavaScript sources does not need it; `scan`
 * stays synchronous and reads the module that `loadTypeScript` loaded.
 */
import { extname } from 'node:path';
import type * as TS from 'typescript';
import { leadingComments, pushStatement, sourceComment, unquote, type LeadingPiece } from './common.js';
import type { Fragment, FragmentScanner, LeadingComment } from './types.js';

/** The openings of a doc comment: `///` (not `////`), `//!` and `/**` (JSDoc; not the empty `/**\/`) */
const DOC_COMMENT = /^\/\/(?:\/(?!\/)|!)|^\/\*\*(?!\/)/;

type TypeScript = typeof TS;

let ts: TypeScript | undefined;

/** Load the TypeScript compiler API that `tsScanner` reads with. A missing `typescript` package is an error that says how to install it. */
export async function loadTypeScript(): Promise<void> {
  if (ts) return;
  try {
    ts = (await import('typescript')).default;
  } catch {
    throw new Error(
      'typescript is not installed. Install it to read the fragments of TypeScript and JavaScript sources:\n' +
      '  npm install --save-dev typescript',
    );
  }
}

/** Options of `tsScanner.scan`: the path decides how the file is parsed (JSX in .tsx .jsx .js .mjs .cjs, type assertions in .ts .mts .cts) */
export interface TsScanOptions {
  test: boolean;
  /** The file path; without it, or with an extension that is not one of `tsExtensions` (a `#!` script), the content is parsed as a .ts file */
  path?: string;
}

/** The extensions of TypeScript and JavaScript files and how each is parsed */
const SCRIPT_KINDS: Readonly<Record<string, keyof typeof TS.ScriptKind>> = {
  '.ts': 'TS', '.mts': 'TS', '.cts': 'TS', '.tsx': 'TSX', '.js': 'JS', '.mjs': 'JS', '.cjs': 'JS', '.jsx': 'JSX',
};

/** The extensions of the files that `tsScanner` reads */
export const tsExtensions: readonly string[] = Object.keys(SCRIPT_KINDS);

/** The names of the calls that are tests in a test file */
const TEST_CALLS = new Set(['describe', 'it', 'test']);

export const tsScanner: FragmentScanner & { scan(content: string, options: TsScanOptions): Fragment[] } = {
  language: 'ts',
  scan(content: string, options: TsScanOptions): Fragment[] {
    if (!ts) throw new Error('The TypeScript compiler API is not loaded: await loadTypeScript() before scanning TypeScript sources');
    const api = ts;
    const extension = options.path === undefined ? '.ts' : extname(options.path);
    const scriptKind = api.ScriptKind[SCRIPT_KINDS[extension] ?? 'TS'];
    const file = api.createSourceFile(options.path ?? 'file.ts', content, api.ScriptTarget.Latest, false, scriptKind);

    const lineOf = (pos: number): number => file.getLineAndCharacterOfPosition(pos).line + 1;
    const fragmentOf = (node: TS.Node, first: TS.Node, kind: Fragment['kind'], name: string): Fragment => ({
      line: lineOf(first.getStart(file)),
      endLine: lineOf(node.getEnd()),
      kind,
      name,
      leadingComments: commentsOf(api, file, content, first, lineOf),
    });

    const fragments: Fragment[] = [];
    const statements = file.statements;

    /** True while the last fragment is a run of statements that the next statement may go on */
    let run = false;
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]!;
      // In a test file an outermost test call is a test; the other fragments are its helpers
      const title = options.test ? testTitle(api, file, statement) : undefined;
      if (title !== undefined) {
        run = false;
        fragments.push(fragmentOf(statement, statement, 'test', title));
        continue;
      }
      const role = roleOf(api, statement);
      if (role === 'none') {
        run = false;
        continue;
      }
      if (role === 'statement') {
        pushStatement(fragments, fragmentOf(statement, statement, 'statement', '<statement>'), run);
        run = true;
        continue;
      }
      run = false;
      // overload signatures and the implementation that follows them are one declaration
      let last = statement;
      while (api.isFunctionDeclaration(last) && !last.body && i + 1 < statements.length) {
        const next = statements[i + 1]!;
        if (!api.isFunctionDeclaration(next) || next.name?.text !== last.name?.text) break;
        last = next;
        i++;
      }
      const name = declarationName(api, file, statement);
      fragments.push(fragmentOf(last, statement, 'declaration', name));
      if (api.isClassDeclaration(statement)) fragments.push(...methodsOf(api, file, statement, name, fragmentOf));
    }
    return fragments;
  },
};

/** How an outermost statement counts: a declaration, a statement that runs when the file is loaded, or no fragment (imports, re-exports) */
function roleOf(api: TypeScript, statement: TS.Statement): 'declaration' | 'statement' | 'none' {
  // `import "x"` runs the module it loads
  if (api.isImportDeclaration(statement)) return statement.importClause ? 'none' : 'statement';
  if (api.isImportEqualsDeclaration(statement) || api.isExportDeclaration(statement) || api.isNamespaceExportDeclaration(statement) || api.isEmptyStatement(statement)) {
    return 'none';
  }
  if (
    api.isFunctionDeclaration(statement) || api.isClassDeclaration(statement) || api.isInterfaceDeclaration(statement) ||
    api.isTypeAliasDeclaration(statement) || api.isEnumDeclaration(statement) || api.isModuleDeclaration(statement) ||
    api.isVariableStatement(statement) || api.isExportAssignment(statement)
  ) {
    return 'declaration';
  }
  return 'statement';
}

function declarationName(api: TypeScript, file: TS.SourceFile, statement: TS.Statement): string {
  if (api.isVariableStatement(statement)) {
    return statement.declarationList.declarations.flatMap((declaration) => bindingNames(api, declaration.name)).join(', ');
  }
  if (api.isExportAssignment(statement)) return 'default';
  const name = (statement as TS.DeclarationStatement).name;
  return name ? unquote(name.getText(file)) : 'default';
}

function bindingNames(api: TypeScript, name: TS.BindingName): string[] {
  if (api.isIdentifier(name)) return [name.text];
  return name.elements.flatMap((element) => (api.isOmittedExpression(element) ? [] : bindingNames(api, element.name)));
}

/** The methods, constructors and accessors of a class; overload signatures and their implementation are one method */
function methodsOf(
  api: TypeScript,
  file: TS.SourceFile,
  owner: TS.ClassDeclaration,
  ownerName: string,
  fragmentOf: (node: TS.Node, first: TS.Node, kind: Fragment['kind'], name: string) => Fragment,
): Fragment[] {
  const methods: Fragment[] = [];
  const members = owner.members;
  for (let i = 0; i < members.length; i++) {
    const member = members[i]!;
    if (!(api.isMethodDeclaration(member) || api.isConstructorDeclaration(member) || api.isGetAccessorDeclaration(member) || api.isSetAccessorDeclaration(member))) {
      continue;
    }
    const name = memberName(api, file, member);
    let last: TS.ClassElement = member;
    while ((api.isMethodDeclaration(last) || api.isConstructorDeclaration(last)) && !last.body && i + 1 < members.length) {
      const next = members[i + 1]!;
      if (!(api.isMethodDeclaration(next) || api.isConstructorDeclaration(next)) || memberName(api, file, next) !== name) break;
      last = next;
      i++;
    }
    methods.push(fragmentOf(last, member, 'method', `${ownerName}.${name}`));
  }
  return methods;
}

function memberName(api: TypeScript, file: TS.SourceFile, member: TS.ClassElement): string {
  if (api.isConstructorDeclaration(member)) return 'constructor';
  const name = member.name!;
  return api.isStringLiteral(name) || api.isNumericLiteral(name) ? name.text : name.getText(file);
}

/**
 * The title of an outermost test call (`describe`, `it`, `test` and their chains such as `.each(…)`, `.skip`, `.only`), or undefined when the
 * statement is not one. The title is the first argument: the text of a string, the source text of anything else.
 */
function testTitle(api: TypeScript, file: TS.SourceFile, statement: TS.Statement): string | undefined {
  if (!api.isExpressionStatement(statement) || !api.isCallExpression(statement.expression)) return undefined;
  const call = statement.expression;
  let callee: TS.Expression = call.expression;
  for (;;) {
    if (api.isPropertyAccessExpression(callee) || api.isCallExpression(callee)) callee = callee.expression;
    else if (api.isTaggedTemplateExpression(callee)) callee = callee.tag;
    else break;
  }
  if (!api.isIdentifier(callee) || !TEST_CALLS.has(callee.text)) return undefined;
  const title = call.arguments[0];
  if (!title) return undefined;
  return api.isStringLiteral(title) || api.isNoSubstitutionTemplateLiteral(title) ? title.text : title.getText(file);
}

/** White space: what lies between the last comment of a trivia and the next token */
const SPACE = /\s*/y;

/**
 * The comments that lead `node`: the comments in the trivia before it and after each of its leading decorators, with the decorators as code
 * between them. A comment on the line of the token before is that token's and not in the trivia that TypeScript returns.
 */
function commentsOf(api: TypeScript, file: TS.SourceFile, content: string, node: TS.Node, lineOf: (pos: number) => number): LeadingComment[] {
  const pieces: LeadingPiece[] = [];
  /** Add the comments of the trivia at `pos`; returns where the token after them begins */
  const trivia = (pos: number): number => {
    let end = pos;
    for (const range of api.getLeadingCommentRanges(content, pos) ?? []) {
      pieces.push({ comment: sourceComment(content.slice(range.pos, range.end), DOC_COMMENT, lineOf(range.pos), lineOf(range.end - 1), false) });
      end = range.end;
    }
    SPACE.lastIndex = end;
    return end + SPACE.exec(content)![0].length;
  };
  trivia(node.pos);
  /** The first token after the decorators: the code that the comments lead */
  let code = node.getStart(file);
  for (const modifier of (api.canHaveDecorators(node) ? node.modifiers : undefined) ?? []) {
    if (!api.isDecorator(modifier)) break;
    pieces.push({ line: lineOf(modifier.getStart(file)), endLine: lineOf(modifier.getEnd() - 1) });
    code = trivia(modifier.getEnd());
  }
  return leadingComments(pieces, lineOf(code));
}
