/**
 * The fragments of a TypeScript or JavaScript file, read with the TypeScript compiler API: the outermost statements of the source file and the
 * members of its outermost classes.
 *
 * `typescript` is loaded at run time (`loadTypeScript`), so that a project without TypeScript or JavaScript sources does not need it; `scan`
 * stays synchronous and reads the module that `loadTypeScript` loaded.
 */
import { extname } from 'node:path';
import type * as TS from 'typescript';
import {
  CodeTokens, leadingComments, pushStatement, sourceComment, unquote, withFingerprints, type FoundFragment, type FoundImport, type LeadingPiece, type SourceComment,
} from './common.js';
import { UnreadableSyntaxError, type Fragment, type FragmentScanner, type LeadingComment, type ScanOptions } from './types.js';

/** The openings of a doc comment: `///` (not `////`), `//!` and `/**` (JSDoc; not the empty `/**\/`) */
// @implements FRAG-3
const DOC_COMMENT = /^\/\/(?:\/(?!\/)|!)|^\/\*\*(?!\/)/;

/**
 * The names of the compiler API that `tsScanner` reads with; `TypeScript` holds no other name of the module, so a use of one is a type error. The
 * members of the nodes that it reads (`getStart`) are typed by the installed version only: test/core/fragments/ts.test.ts lists those that
 * TypeScript 5.0 has too.
 */
// @implements FRAG-3
const API = [
  'LanguageVariant', 'ModuleDetectionKind', 'ModuleKind', 'ModuleResolutionKind', 'NodeFlags', 'ObjectFlags', 'ScriptKind', 'ScriptTarget', 'SymbolFlags', 'SyntaxKind', 'TypeFlags', 'canHaveDecorators', 'createCompilerHost', 'createModuleResolutionCache', 'createProgram', 'createScanner', 'createSourceFile',
  'flattenDiagnosticMessageText', 'forEachChild', 'getDecorators', 'getLeadingCommentRanges', 'getModeForUsageLocation',
  'isArrowFunction', 'isAsExpression', 'isBinaryExpression', 'isBlock', 'isBindingElement', 'isClassLike', 'isClassStaticBlockDeclaration', 'isComputedPropertyName', 'isElementAccessExpression', 'isExternalModuleReference',
  'isFunctionLike', 'isImportTypeNode', 'isJsxAttribute', 'isJsxExpression', 'isJsxOpeningLikeElement', 'isLiteralTypeNode', 'isMethodSignature', 'isNamespaceImport', 'isNewExpression', 'isNoSubstitutionTemplateLiteral', 'isObjectBindingPattern', 'isParameter',
  'isObjectLiteralExpression', 'isParenthesizedExpression', 'isPropertyAssignment', 'isPropertyDeclaration', 'isPropertySignature', 'isQualifiedName', 'isReturnStatement', 'isShorthandPropertyAssignment', 'isSourceFile',
  'isArrayLiteralExpression', 'isSpreadAssignment', 'isSpreadElement', 'isStatement', 'isTemplateExpression', 'isTypeAssertionExpression', 'isTypePredicateNode', 'isVariableDeclaration', 'parseJsonConfigFileContent', 'readConfigFile',
  'resolveModuleName', 'sys',
  'isAwaitExpression', 'isCallExpression', 'isClassDeclaration', 'isConstructorDeclaration', 'isDecorator', 'isEmptyStatement', 'isEnumDeclaration',
  'isExportAssignment', 'isExportDeclaration', 'isExpressionStatement', 'isFunctionDeclaration', 'isGetAccessorDeclaration',
  'isIdentifier', 'isImportDeclaration', 'isImportEqualsDeclaration', 'isImportSpecifier', 'isNamedImports', 'isInterfaceDeclaration', 'isMethodDeclaration',
  'isModuleDeclaration', 'isNamespaceExportDeclaration', 'isNumericLiteral', 'isOmittedExpression', 'isPropertyAccessExpression',
  'isSetAccessorDeclaration', 'isStringLiteral', 'isStringLiteralLike', 'isTaggedTemplateExpression', 'isTypeAliasDeclaration',
  'isVariableStatement', 'version',
] as const satisfies readonly (keyof typeof TS)[];

// @implements FRAG-3
export type TypeScript = Pick<typeof TS, (typeof API)[number]>;

// @implements FRAG-3
let ts: TypeScript | undefined;
/** A program without files: the public API tells the syntax errors of a source file through a program only */
// @implements FRAG-3
let program: TS.Program | undefined;

/**
 * Load the TypeScript compiler API that `tsScanner` reads with. A missing `typescript` package, and one without this API (TypeScript 7 exports its
 * version only), is an error that says what to install.
 */
// @implements FRAG-3
export async function loadTypeScript(): Promise<void> {
  if (ts) return;
  let found: Partial<typeof TS>;
  try {
    found = (await import('typescript')).default;
  } catch {
    throw new Error(
      'typescript is not installed. Install it to read the fragments of TypeScript and JavaScript sources:\n' +
      '  npm install --save-dev typescript@6',
    );
  }
  if (API.some((name) => found[name] === undefined)) {
    throw new Error(
      `The installed typescript (${found.version ?? 'of an unknown version'}) has no compiler API to read the fragments of TypeScript and JavaScript sources with. ` +
      'Install TypeScript 5 or 6:\n' +
      '  npm install --save-dev typescript@6',
    );
  }
  ts = found as TypeScript;
  program = ts.createProgram([], { noLib: true, types: [] });
}

/** The compiler API that `loadTypeScript` loaded, for the reader of what the code uses (src/core/premises/ts.ts) */
// @implements FRAG-3
export function typescript(): TypeScript {
  if (!ts) throw new Error('The TypeScript compiler API is not loaded: await loadTypeScript() before reading what TypeScript sources use');
  return ts;
}

/** Options of `tsScanner.scan`: the path decides how the file is parsed (JSX in .tsx .jsx .js .mjs .cjs, type assertions in .ts .mts .cts) */
// @implements FRAG-3
export interface TsScanOptions extends ScanOptions {
  /** The file path; without it, or with an extension that is not one of `tsExtensions` (a `#!` script), the content is parsed as a .ts file */
  path?: string;
}

/** The extensions of TypeScript and JavaScript files and how each is parsed */
// @implements FRAG-3
export const SCRIPT_KINDS: Readonly<Record<string, keyof typeof TS.ScriptKind>> = {
  '.ts': 'TS', '.mts': 'TS', '.cts': 'TS', '.tsx': 'TSX', '.js': 'JS', '.mjs': 'JS', '.cjs': 'JS', '.jsx': 'JSX',
};

/** The extensions of the files that `tsScanner` reads */
// @implements FRAG-3
export const tsExtensions: readonly string[] = Object.keys(SCRIPT_KINDS);

/** The names of the calls that are tests in a test file */
// @implements FRAG-3
const TEST_CALLS = new Set(['describe', 'it', 'test']);

/** The members of a test call that run it once for each of their cases, with the values of the case in the title */
// @implements FRAG-3
const CASE_CALLS = new Set(['each', 'for']);

/** The calls of a test file that run no test: the hooks, and the members of `vi` and `jest` */
// @implements FRAG-3
const HOOK_CALLS = new Set(['beforeAll', 'afterAll', 'beforeEach', 'afterEach']);
// @implements FRAG-3
const MOCK_OBJECTS = new Set(['vi', 'jest']);

/** The places of the values in a title of `.each`: `%s` and the other formats of Vitest and Jest, `$name`, `$a.b`, `$#` */
// @implements FRAG-3
const TITLE_VALUE = /%[sdifjoOcp#$%]|\$(?:#|[$\p{ID_Continue}.]+)/gu;

// @implements FRAG-3
export const tsScanner: FragmentScanner & { scan(content: string, options: TsScanOptions): Fragment[] } = {
  language: 'ts',
  scan(content: string, options: TsScanOptions): Fragment[] {
    if (!ts) throw new Error('The TypeScript compiler API is not loaded: await loadTypeScript() before scanning TypeScript sources');
    const api = ts;
    const extension = options.path === undefined ? '.ts' : extname(options.path);
    const scriptKind = api.ScriptKind[SCRIPT_KINDS[extension] ?? 'TS'];
    const file = api.createSourceFile(options.path ?? 'file.ts', content, api.ScriptTarget.Latest, false, scriptKind);

    const lineOf = (pos: number): number => file.getLineAndCharacterOfPosition(pos).line + 1;
    // a `#!` script is parsed as TypeScript, and is JavaScript as often
    refuseUnreadable(api, file, lineOf, SCRIPT_KINDS[extension]?.startsWith('TS') ?? false);
    const fragmentOf = (node: TS.Node, first: TS.Node, kind: Fragment['kind'], name: string): FoundFragment => ({
      line: lineOf(first.getStart(file)),
      endLine: lineOf(node.getEnd()),
      start: first.getStart(file),
      end: node.getEnd(),
      kind,
      name,
      leadingComments: commentsOf(api, file, content, first, lineOf),
    });

    const fragments: FoundFragment[] = [];
    const statements = file.statements;

    /** True while the last fragment is a run of statements that the next statement may go on */
    let run = false;
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]!;
      // In a test file an outermost test call is a test; the other fragments are its helpers
      const title = options.test ? testTitle(api, file, statement) : undefined;
      if (title !== undefined) {
        run = false;
        fragments.push({ ...fragmentOf(statement, statement, 'test', title.name), ...title });
        continue;
      }
      // and so is an outermost call with `@verifies` before it: the function that it calls holds the tests
      const called = options.test && options.verifies ? calledName(api, file, statement) : undefined;
      if (called !== undefined) {
        const shared = fragmentOf(statement, statement, 'test', called);
        if (options.verifies!(shared.leadingComments)) {
          run = false;
          fragments.push({ ...shared, titles: 'shared' });
          continue;
        }
      }
      const role = roleOf(api, statement);
      if (role === 'none') {
        run = false;
        continue;
      }
      const text = (): string => statement.getText(file).split(/\r?\n/, 1)[0]!;
      /** The mark of an outermost statement with `@verifies` that is no test and runs tests: no result can be tied to it by a name */
      const heldTests = (fragment: FoundFragment): Pick<Fragment, 'holdsTests'> =>
        options.test && options.verifies?.(fragment.leadingComments) && (holdsTestCall(api, statement) || awaitsTests(api, statement)) ? { holdsTests: text() } : {};
      if (role === 'statement') {
        const own = fragmentOf(statement, statement, 'statement', '<statement>');
        pushStatement(fragments, { ...own, ...heldTests(own) }, run);
        run = true;
        if (options.test && mayRunTests(api, statement)) {
          const last = fragments[fragments.length - 1]!;
          (last.unknownTests ??= []).push({ line: lineOf(statement.getStart(file)), name: text() });
        }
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
      const declared = fragmentOf(last, statement, 'declaration', name);
      fragments.push({ ...declared, ...(api.isVariableStatement(statement) ? heldTests(declared) : {}) });
      if (api.isClassDeclaration(statement)) fragments.push(...methodsOf(api, file, statement, name, fragmentOf));
    }
    options.comments?.push(...commentsBefore(api, file, content, fragments[0]?.line, lineOf));
    return withFingerprints(fragments, tokensOf(api, file, content), options, importsOf(api, file), fileDirectives(content.slice(0, statements[0]?.getStart(file) ?? content.length)));
  },
};

/** The comments that tell a tool what to do with the whole file: how JSX is built, which types are read, that no error is told, and in what the tests run. They are before its first statement */
// @implements FRAG-3, FINGERPRINT-1
const FILE_DIRECTIVE = /@(?:jsx\w*|ts-nocheck|(?:vitest|jest)-environment[\w-]*)(?![\w-])[^\n*]*|\/\/\/\s*<reference[^\n]*/g;
// @implements FRAG-3, FINGERPRINT-1
const fileDirectives = (head: string): string[] => [...head.matchAll(FILE_DIRECTIVE)].map(([directive]) => directive.trim());

/** The comments that tell a tool what to do with the code after them: the errors of a line, and how a build loads a module. Those of a linter or a formatter change nothing that runs */
// @implements FRAG-3, FINGERPRINT-1
const DIRECTIVE = /(?<=(?:\/\/|\/\*|\*)\s*)@ts-(?:ignore|expect-error)(?![\w-])|@vite-ignore(?![\w-])|(?<=\/\*[^*]*)webpack[A-Z]\w*\s*:[^,*]*/g;

/** The imports of the file with the names that they bind, each with the module and the name there (`default`, `*`) */
// @implements FRAG-3, FINGERPRINT-6
function importsOf(api: TypeScript, file: TS.SourceFile): FoundImport[] {
  return file.statements.flatMap((statement): FoundImport[] => {
    const place = { start: statement.getStart(file), end: statement.getEnd() };
    if (api.isImportEqualsDeclaration(statement)) return [{ ...place, names: [{ name: statement.name.text, from: statement.moduleReference.getText(file) }] }];
    if (!api.isImportDeclaration(statement) || statement.importClause === undefined) return [];
    const { name, namedBindings } = statement.importClause;
    const of = (local: TS.Identifier, imported: string) => ({ name: local.text, from: `${statement.moduleSpecifier.getText(file).slice(1, -1)} ${imported}` });
    const named = namedBindings === undefined ? [] : api.isNamedImports(namedBindings)
      ? namedBindings.elements.map((element) => of(element.name, (element.propertyName ?? element.name).text))
      : [of(namedBindings.name, '*')];
    return [{ ...place, names: [...(name === undefined ? [] : [of(name, 'default')]), ...named] }];
  });
}

/** The statements and the members that a line break may end in place of a `;` */
// @implements FRAG-3, FINGERPRINT-1
const ENDED_BY_LINE_BREAK = [
  'VariableStatement', 'ExpressionStatement', 'ReturnStatement', 'ThrowStatement', 'BreakStatement', 'ContinueStatement', 'DebuggerStatement', 'DoStatement',
  'ImportDeclaration', 'ImportEqualsDeclaration', 'ExportDeclaration', 'ExportAssignment', 'NamespaceExportDeclaration', 'TypeAliasDeclaration',
  'FunctionDeclaration', 'ModuleDeclaration', 'PropertyDeclaration', 'MethodDeclaration', 'Constructor', 'GetAccessor', 'SetAccessor',
  'PropertySignature', 'MethodSignature', 'CallSignature', 'ConstructSignature', 'IndexSignature',
] as const satisfies readonly (keyof typeof TS.SyntaxKind)[];
/** The literals that a scanner reads right only where the parser asks for them: one token each, with the white space in it */
// @implements FRAG-3, FINGERPRINT-1
const LITERALS = [
  'RegularExpressionLiteral', 'NoSubstitutionTemplateLiteral', 'TemplateHead', 'TemplateMiddle', 'TemplateTail',
] as const satisfies readonly (keyof typeof TS.SyntaxKind)[];
/** The text between JSX elements that JSX leaves out: white space with a line break */
// @implements FRAG-3, FINGERPRINT-1
const JSX_LAYOUT = /^[ \t\r]*\n[ \t\r\n]*$/;

/**
 * The tokens of the file, read with the scanner of the compiler API: the literals are those that the parser found, and the end of a statement or
 * of a member is one mark, whether a `;` or a line break ends it (`return` and `a` on two lines are two statements).
 */
// @implements FRAG-3, FINGERPRINT-1
function tokensOf(api: TypeScript, file: TS.SourceFile, content: string): () => CodeTokens {
  const { JsxAttribute, JsxText } = api.SyntaxKind;
  const kindsOf = (names: readonly (keyof typeof TS.SyntaxKind)[]): Set<TS.SyntaxKind> => new Set(names.map((name) => api.SyntaxKind[name]));
  const endedByLineBreak = kindsOf(ENDED_BY_LINE_BREAK);
  const literalKinds = kindsOf(LITERALS);
  const literals: { pos: number; end: number }[] = [];
  const ends = new Set<number>();
  /** The `,` that end a member of a type, as a `;` does */
  const commas = new Set<number>();
  const visit = (node: TS.Node): void => {
    const { kind, end } = node;
    // the text of JSX begins right after the token before it
    if (kind === JsxText) literals.push({ pos: node.pos, end });
    else if (literalKinds.has(kind)) literals.push({ pos: node.getStart(file), end });
    else if (kind === JsxAttribute) {
      // a string of an attribute has no escapes and may have line breaks
      const { initializer } = node as TS.JsxAttribute;
      if (initializer !== undefined && api.isStringLiteral(initializer)) literals.push({ pos: initializer.getStart(file), end });
    }
    if (endedByLineBreak.has(kind) && (node as TS.FunctionDeclaration).body === undefined) {
      if (content[end - 1] === ',') commas.add(end);
      else if (content[end - 1] !== ';') ends.add(end);
    }
    api.forEachChild(node, visit);
  };
  visit(file);
  // The tree is not kept: the scanner reads with the places of the literals and of the ends alone
  return () => readTokens(api, content, literals, ends, commas);
}

// @implements FRAG-3, FINGERPRINT-1
function readTokens(api: TypeScript, content: string, literals: readonly { pos: number; end: number }[], ends: ReadonlySet<number>, commas: ReadonlySet<number>): CodeTokens {
  // the last statement of a block, and the last member of a type, need no end
  const code = new CodeTokens(content, undefined, ['}']);
  const { EndOfFileToken, SemicolonToken } = api.SyntaxKind;
  const scanner = api.createScanner(api.ScriptTarget.Latest, true, api.LanguageVariant.Standard, content);
  /** Adds the directives of the comments before a token as tokens of the code that begins with it */
  const directed = /@ts-|webpack|@vite-/.test(content);
  const directives = (from: number, to: number): void => {
    if (directed) for (const [directive] of content.slice(from, to).matchAll(DIRECTIVE)) code.add(to, to, directive.trim());
  };
  let end = 0;
  for (let next = 0; ;) {
    const literal = literals[next];
    // the text of JSX begins with its white space, so it is there before the scanner reads on
    const kind = literal?.pos === end ? undefined : scanner.scan();
    if (literal !== undefined && (kind === undefined || literal.pos === scanner.getTokenPos())) {
      next++;
      if (kind !== undefined) directives(end, literal.pos);
      ({ end } = literal);
      if (!JSX_LAYOUT.test(content.slice(literal.pos, end))) code.add(literal.pos, end);
      scanner.setText(content, end);
    } else {
      if (kind === EndOfFileToken) return code;
      directives(end, scanner.getTokenPos());
      end = scanner.getTextPos();
      if (kind === SemicolonToken || commas.has(end)) code.mark();
      else code.add(scanner.getTokenPos(), end);
    }
    if (ends.has(end)) code.mark();
  }
}

/**
 * The codes of the diagnostics of a JavaScript file whose fragments the parser reads right: of what TypeScript refuses and a script of Node.js or
 * its build takes — an octal number and escape, `\8` and a decimal with a zero before it (1121, 1487, 1488, 1489), a decorator of a parameter or a
 * function (1206; 1219 in TypeScript 4), any escape in a tagged template (1125, 1198, 1199; not in TypeScript 5.9) — and of TypeScript syntax (8002
 * to 8038). A code has the same meaning in every version that has it.
 */
// @implements FRAG-3
const READ_IN_JAVASCRIPT = new Set([1121, 1125, 1198, 1199, 1206, 1219, 1487, 1488, 1489]);

/**
 * Throws for a file with syntax that the installed TypeScript does not know (it may be older than the syntax) or that is wrong: the parser goes on
 * after it, and the fragments that it finds are not those of the file. `typescript` is true for a file with an extension of TypeScript.
 */
// @implements FRAG-3
function refuseUnreadable(api: TypeScript, file: TS.SourceFile, lineOf: (pos: number) => number, typescript: boolean): void {
  const error = program!.getSyntacticDiagnostics(file).find(({ code }) => typescript || !(READ_IN_JAVASCRIPT.has(code) || (code >= 8000 && code < 9000)));
  if (error === undefined) return;
  const text = typeof error.messageText === 'string' ? error.messageText : error.messageText.messageText;
  throw new UnreadableSyntaxError(`The installed TypeScript ${api.version} cannot read the syntax of the file: ${text}`, lineOf(error.start));
}

/**
 * The comments before the outermost statements, up to the first fragment, which begins on the line `first` (of a file without fragments, to its
 * end). A comment on the line of the statement before it is that statement's and not in the trivia that TypeScript returns.
 */
// @implements FRAG-3
function commentsBefore(
  api: TypeScript,
  file: TS.SourceFile,
  content: string,
  first: number | undefined,
  lineOf: (pos: number) => number,
): SourceComment[] {
  const comments: SourceComment[] = [];
  for (const node of [...file.statements, file.endOfFileToken]) {
    for (const { pos, end } of api.getLeadingCommentRanges(content, node.pos) ?? []) {
      comments.push(sourceComment(content.slice(pos, end), DOC_COMMENT, lineOf(pos), lineOf(end - 1), false));
    }
    if (first !== undefined && lineOf(node.getStart(file)) >= first) break;
  }
  return comments;
}

/** How an outermost statement counts: a declaration, a statement that runs when the file is loaded, or no fragment (imports, re-exports) */
// @implements FRAG-3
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

// @implements FRAG-3
function declarationName(api: TypeScript, file: TS.SourceFile, statement: TS.Statement): string {
  if (api.isVariableStatement(statement)) {
    return statement.declarationList.declarations.flatMap((declaration) => bindingNames(api, declaration.name)).join(', ');
  }
  if (api.isExportAssignment(statement)) return 'default';
  const name = (statement as TS.DeclarationStatement).name;
  return name ? unquote(name.getText(file)) : 'default';
}

// @implements FRAG-3
function bindingNames(api: TypeScript, name: TS.BindingName): string[] {
  if (api.isIdentifier(name)) return [name.text];
  return name.elements.flatMap((element) => (api.isOmittedExpression(element) ? [] : bindingNames(api, element.name)));
}

/** The methods, constructors and accessors of a class; overload signatures and their implementation are one method */
// @implements FRAG-3
function methodsOf(
  api: TypeScript,
  file: TS.SourceFile,
  owner: TS.ClassDeclaration,
  ownerName: string,
  fragmentOf: (node: TS.Node, first: TS.Node, kind: Fragment['kind'], name: string) => FoundFragment,
): FoundFragment[] {
  const methods: FoundFragment[] = [];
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

// @implements FRAG-3
function memberName(api: TypeScript, file: TS.SourceFile, member: TS.ClassElement): string {
  if (api.isConstructorDeclaration(member)) return 'constructor';
  const name = member.name!;
  return api.isStringLiteral(name) || api.isNumericLiteral(name) ? name.text : name.getText(file);
}

/**
 * The title of an outermost test call (`describe`, `it`, `test` and their chains such as `.each(…)`, `.skip`, `.only`), or undefined when the
 * statement is not one. The title is the first argument: the text of a string, the source text of anything else (then `titles` is `unknown`).
 */
// @implements FRAG-3
function testTitle(api: TypeScript, file: TS.SourceFile, statement: TS.Statement): Pick<Fragment, 'name' | 'titles'> | undefined {
  if (!api.isExpressionStatement(statement) || !api.isCallExpression(statement.expression)) return undefined;
  const call = statement.expression;
  const { root, members } = calleeOf(api, call);
  if (!TEST_CALLS.has(root)) return undefined;
  const title = call.arguments[0];
  if (!title) return undefined;
  if (!api.isStringLiteralLike(title)) return { name: title.getText(file), titles: 'unknown' };
  return { name: title.text, ...(members.some((member) => CASE_CALLS.has(member)) ? { titles: title.text.split(TITLE_VALUE) } : {}) };
}

/** What a call calls: the name at the root of its chain (`it` of `it.skip.each([1])('…')`; empty when it is no name) and the members of the chain */
// @implements FRAG-3
function calleeOf(api: TypeScript, call: TS.CallExpression): { root: string; members: string[] } {
  const members: string[] = [];
  let callee: TS.Expression = call.expression;
  for (;;) {
    if (api.isPropertyAccessExpression(callee)) members.push(callee.name.text);
    if (api.isPropertyAccessExpression(callee) || api.isCallExpression(callee)) callee = callee.expression;
    else if (api.isTaggedTemplateExpression(callee)) callee = callee.tag;
    else return { root: api.isIdentifier(callee) ? callee.text : '', members };
  }
}

/** True when an outermost statement that is no test may run tests: it holds a call of a test, or is a call that is no hook and none of `vi` or `jest` */
// @implements FRAG-3
function mayRunTests(api: TypeScript, statement: TS.Statement): boolean {
  return (api.isExpressionStatement(statement) && callsTests(api, statement.expression)) || holdsTestCall(api, statement);
}

/** True for a call that may run tests: no hook, and none of `vi` or `jest` */
// @implements FRAG-3
function callsTests(api: TypeScript, expression: TS.Expression): boolean {
  if (!api.isCallExpression(expression)) return false;
  const { root, members } = calleeOf(api, expression);
  return !(members.length === 0 ? HOOK_CALLS : MOCK_OBJECTS).has(root);
}

/** True for `await suite(…)`: an awaited call that may run tests */
// @implements FRAG-3
function awaitsTests(api: TypeScript, statement: TS.Statement): boolean {
  return api.isExpressionStatement(statement) && api.isAwaitExpression(statement.expression) && callsTests(api, statement.expression.expression);
}

/** True when a call of a test is anywhere in the node */
// @implements FRAG-3
function holdsTestCall(api: TypeScript, node: TS.Node): boolean {
  return (api.isCallExpression(node) && TEST_CALLS.has(calleeOf(api, node).root)) || (api.forEachChild(node, (child) => holdsTestCall(api, child)) ?? false);
}

/**
 * The name of an outermost call as a test of shared tests, or undefined when the statement is not a call: the first argument when it is a
 * string, or else the function that it calls (`suite`, `suites.shared`; of `suite(a)(b)`, `suite`), `<call>` for a function without a name.
 */
// @implements FRAG-3
function calledName(api: TypeScript, file: TS.SourceFile, statement: TS.Statement): string | undefined {
  if (!api.isExpressionStatement(statement) || !api.isCallExpression(statement.expression)) return undefined;
  const title = statement.expression.arguments[0];
  if (title && api.isStringLiteralLike(title)) return title.text;
  let callee: TS.Expression = statement.expression;
  while (api.isCallExpression(callee)) callee = callee.expression;
  return api.isIdentifier(callee) || api.isPropertyAccessExpression(callee) ? callee.getText(file) : '<call>';
}

/** White space: what lies between the last comment of a trivia and the next token */
// @implements FRAG-3
const SPACE = /\s*/y;

/**
 * The comments that lead `node`: the comments in the trivia before it and after each of its leading decorators, with the decorators as code
 * between them. A comment on the line of the token before is that token's and not in the trivia that TypeScript returns.
 */
// @implements FRAG-3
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
