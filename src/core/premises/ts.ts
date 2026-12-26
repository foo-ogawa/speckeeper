/**
 * What the blocks of TypeScript and JavaScript use, told by the type checker: the declaration of each name, and for a member of a value every class and object of the project that
 * the type of the value lets through. One program holds all files, so that a class of one package is found for an interface of another one.
 *
 * The program reads the files that git tracks and the packages, and no other file: a build output that is there, or not, decides nothing. It
 * works with TypeScript 5.0 and later (`isTypeAssignableTo` is there in all of them, and declared since 5.4).
 */
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { dirname, extname, join, posix, relative, sep } from 'node:path';
import type * as TS from 'typescript';
import { SCRIPT_KINDS, typescript, type TypeScript } from '../fragments/ts.js';
import { PremiseError, type BlockUses, type LanguageReader, type LoadUses, type ProjectBlocks, type Undecided, type Use, type WidenedBy, type WidenedTo, type WrittenPath } from './types.js';

/** What an import or a path of a module is of */
// @implements FINGERPRINT-7
type Resolved = { file: string } | { is: 'package' | 'build' | 'missing' | 'outside' } | { is: 'absent'; name: string };

/** A class or an object of the project with a member of a name, or a place that puts one in a value (`value.run = …`): the block that is reached with it */
// @implements FINGERPRINT-8
interface Holder {
  /** The class, the object as it is written, or the assignment */
  node: TS.ClassLikeDeclaration | TS.ObjectLiteralExpression | TS.BinaryExpression;
  member: TS.Node;
  block: number;
  isStatic: boolean;
}

/** The names of the members of a type, and of those that a value of it has to have; `isWeak` when it has members and needs none */
// @implements FINGERPRINT-8
interface MemberNames {
  all: ReadonlySet<string>;
  needed: readonly string[];
  isWeak: boolean;
}

/** A value of the type `from` that is said to be of the type `to`. The type that it had is not known when `from` is undefined */
// @implements FINGERPRINT-8
interface Claim {
  from: TS.Type | undefined;
  to: TS.Type;
}

/** The methods that are called without their names */
// @implements FINGERPRINT-8
const CALLED_UNNAMED = new Set(['constructor', 'toString', 'toJSON', 'valueOf', 'toLocaleString', 'then']);
/** The objects whose members are globals */
// @implements FINGERPRINT-8
const GLOBAL_OBJECTS = new Set(['globalThis', 'window', 'global', 'self']);
/** The functions of fs that only write, remove or take no path: with a path in a variable, no other function of it is taken for one */
// @implements FINGERPRINT-8
const WRITES = /^(?:write|append|mkdir|mkdtemp|rm|unlink|chmod|chown|lchmod|lchown|utimes|lutimes|truncate|symlink|close|f(?:chmod|chown|datasync|stat|sync|truncate|utimes)|read(?:Sync|v|vSync)?$|writev|constants)/;
/** The modules of Node.js whose functions make, read or run a path */
// @implements FINGERPRINT-8
const SYSTEM = new Set(['path', 'url', 'fs', 'fs/promises', 'child_process', 'worker_threads']);
/** The part of a path that is in a variable */
// @implements FINGERPRINT-8
const MADE = '\0';

/** A function of Node.js: its module without `node:`, and its name there, which is empty for the module itself */
// @implements FINGERPRINT-8
interface SystemFunction {
  module: string;
  name: string;
}

/** The name of a declaration that is added after the text of a file: a type of the file with `any` for each of its parameters */
// @implements FINGERPRINT-8
const ANY = '__speckeeper_any_';

// @implements FINGERPRINT-7, FINGERPRINT-8
export function tsReader(project: ProjectBlocks): LanguageReader & { withoutSettings: boolean } {
  return new TsReader(typescript(), project);
}

// @implements FINGERPRINT-7, FINGERPRINT-8
class TsReader implements LanguageReader {
  /** No tsconfig.json is there: the code is read with settings of speckeeper, and more of the types may be unknown */
  // @implements FINGERPRINT-8
  readonly withoutSettings: boolean;
  // @implements FINGERPRINT-7
  private readonly program: TS.Program;
  // @implements FINGERPRINT-7
  private readonly checker: TS.TypeChecker;
  // @implements FINGERPRINT-7
  private readonly modules: Modules;
  /** By the name of a member */
  // @implements FINGERPRINT-8
  private readonly holders = new Map<string, Holder[]>();
  // @implements FINGERPRINT-8
  private readonly called = new Map<string | undefined, readonly Holder[]>();
  /** The objects that take the members of another one (`{ ...base, name }`) */
  // @implements FINGERPRINT-8
  private readonly spreads: { node: TS.ObjectLiteralExpression; block: number }[] = [];
  // @implements FINGERPRINT-8
  private readonly claimed: (TS.AsExpression | TS.TypeAssertion | TS.TypePredicateNode)[] = [];
  // @implements FINGERPRINT-8
  private claims: Claim[] | undefined;
  /** The types with `any` for their parameters, by the file and the place of the declaration */
  // @implements FINGERPRINT-8
  private readonly anyTypes = new Map<string, TS.TypeNode>();
  // @implements FINGERPRINT-8
  private readonly related = new Map<TS.Type, Map<TS.Type, boolean>>();
  // @implements FINGERPRINT-8
  private readonly shapes = new Map<TS.Type, TS.Type>();
  // @implements FINGERPRINT-8
  private readonly byShape = new Map<string, TS.Type>();
  // @implements FINGERPRINT-8
  private readonly ids = new Map<TS.Type, number>();
  // @implements FINGERPRINT-8
  private readonly names = new Map<TS.Type, MemberNames>();
  /** The classes and the objects by the names of their members */
  // @implements FINGERPRINT-8
  private byMember: Map<string, Set<Holder['node']>> | undefined;
  // @implements FINGERPRINT-8
  private readonly standing = new Map<TS.Type, Map<string | undefined, readonly Holder[]>>();
  // @implements FINGERPRINT-8
  private readonly membersIn = new Map<readonly Holder[], Members>();
  // @implements FINGERPRINT-8
  private readonly unsure = new Map<TS.Node, boolean>();
  // @implements FINGERPRINT-8
  private readonly escaping = new Map<TS.Type, number[]>();
  // @implements FINGERPRINT-8
  private readonly within = new Map<TS.Type, { inside: readonly TS.Type[]; methods: readonly number[] }>();
  /** What each member of a type may be: one list for all that use it */
  // @implements FINGERPRINT-8
  private readonly members = new Map<TS.Type, Map<string | undefined, Members | 'unknown'>>();
  /** The lines whose errors are ignored, of each file; undefined for a file whose errors are all ignored */
  // @implements FINGERPRINT-8
  private readonly distrusted = new Map<TS.SourceFile, Set<number> | undefined>();

  // @implements FINGERPRINT-7, FINGERPRINT-8
  constructor(private readonly api: TypeScript, private readonly project: ProjectBlocks) {
    this.modules = new Modules(api, project);
    this.program = this.modules.program;
    this.checker = this.program.getTypeChecker();
    this.withoutSettings = this.modules.withoutSettings;
    for (const path of this.modules.files) this.survey(path, this.modules.sourceOf(path)!);
  }

  /** Collects from a file what a member of a value anywhere may be of: the members of the classes and the objects, and the types that values are said to have */
  // @implements FINGERPRINT-8
  private survey(path: string, file: TS.SourceFile): void {
    const { api } = this;
    const length = this.project.sources.get(path)!.content.length;
    for (const statement of file.statements) {
      if (statement.getStart(file) < length || !api.isVariableStatement(statement)) continue;
      const { name, type } = statement.declarationList.declarations[0]!;
      this.anyTypes.set(`${path}:${name.getText(file).slice(ANY.length)}`, type!);
    }
    const hold = (node: Holder['node'], member: TS.Node, name: TS.PropertyName | undefined, isStatic: boolean): void => {
      if (name === undefined) return;
      const text = this.nameOf(name);
      const block = this.blockAt(path, member.getStart(file));
      if (text !== undefined && block !== undefined) void (this.holders.get(text)?.push({ node, member, block, isStatic }) ?? this.holders.set(text, [{ node, member, block, isStatic }]));
    };
    const visit = (node: TS.Node): void => {
      if (api.isBinaryExpression(node) && node.operatorToken.kind === api.SyntaxKind.EqualsToken) {
        if (api.isPropertyAccessExpression(node.left)) hold(node, node, node.left.name as TS.PropertyName, false);
        else if (api.isElementAccessExpression(node.left) && api.isStringLiteralLike(node.left.argumentExpression)) hold(node, node, node.left.argumentExpression, false);
      } else if (api.isClassLike(node)) {
        for (const member of node.members) hold(node, member, member.name, ((member as { modifiers?: readonly TS.ModifierLike[] }).modifiers ?? []).some(({ kind }) => kind === api.SyntaxKind.StaticKeyword));
      } else if (api.isObjectLiteralExpression(node)) {
        for (const member of node.properties) hold(node, member, member.name, false);
        const block = this.blockAt(path, node.getStart(file));
        if (block !== undefined && node.properties.some((member) => api.isSpreadAssignment(member))) this.spreads.push({ node, block });
      } else if (api.isTypePredicateNode(node)) {
        if (node.type !== undefined) this.claimed.push(node);
      } else if ((api.isAsExpression(node) || api.isTypeAssertionExpression(node)) && node.type.getText(file) !== 'const') this.claimed.push(node);
      api.forEachChild(node, visit);
    };
    for (const statement of file.statements) if (statement.getStart(file) < length) visit(statement);
  }

  /** The text of a name that is written, also of a well-known symbol (`[Symbol.iterator]`); undefined for one that is made */
  // @implements FINGERPRINT-8
  private nameOf(name: TS.PropertyName | TS.Expression): string | undefined {
    const { api } = this;
    if (api.isComputedPropertyName(name)) return api.isStringLiteralLike(name.expression) || api.isNumericLiteral(name.expression) ? name.expression.text : `[${name.expression.getText()}]`;
    if (api.isStringLiteralLike(name) || api.isNumericLiteral(name) || api.isIdentifier(name)) return name.text;
    return name.getText();
  }

  /** The innermost block of a file at an offset */
  // @implements FINGERPRINT-7
  private blockAt(path: string, offset: number): number | undefined {
    let found: number | undefined;
    for (const index of this.project.ofFile.get(path) ?? []) {
      const { start, end } = this.project.blocks[index]!;
      if (start <= offset && offset < end && (found === undefined || start >= this.project.blocks[found]!.start)) found = index;
    }
    return found;
  }

  /** The blocks of the declarations of a symbol, through the imports; none for one that is declared outside the project */
  // @implements FINGERPRINT-7
  private blocksOf(symbol: TS.Symbol | undefined): number[] {
    const blocks = (this.throughImports(symbol)?.declarations ?? []).flatMap((declaration) => {
      const file = declaration.getSourceFile();
      const path = this.modules.pathOf(file);
      return path === undefined ? [] : (this.blockAt(path, declaration.getStart(file)) ?? []);
    });
    return [...new Set(blocks)];
  }

  // @implements FINGERPRINT-7
  private throughImports(symbol: TS.Symbol | undefined): TS.Symbol | undefined {
    return symbol !== undefined && (symbol.flags & this.api.SymbolFlags.Alias) !== 0 ? this.checker.getAliasedSymbol(symbol) : symbol;
  }

  /** The file of the project that a name stands for as a module (`import * as a`) */
  // @implements FINGERPRINT-7
  private moduleOf(symbol: TS.Symbol | undefined): string | undefined {
    const declaration = this.throughImports(symbol)?.declarations?.[0];
    return declaration !== undefined && this.api.isSourceFile(declaration) ? this.modules.pathOf(declaration) : undefined;
  }

  /** All blocks of a file, with those that it gives on from other files */
  // @implements FINGERPRINT-7
  private wholeModule(path: string): Use {
    const file = this.modules.sourceOf(path);
    const symbol = file === undefined ? undefined : this.checker.getSymbolAtLocation(file);
    return { files: [path], blocks: symbol === undefined ? [] : this.checker.getExportsOfModule(symbol).flatMap((each) => this.blocksOf(each)) };
  }

  // @implements FINGERPRINT-8
  holding(name: string): number[] {
    return [...new Set(this.callables(name).map(({ block }) => block))];
  }

  /** The holders of a name, or of any one, whose member can be called. Each is asked for once: the type of a member of an object takes that of all of the object */
  // @implements FINGERPRINT-8
  private callables(name?: string): readonly Holder[] {
    let found = this.called.get(name);
    if (found === undefined) {
      found = name === undefined ? [...this.holders.keys()].flatMap((each) => this.callables(each)) : [...(this.holders.get(name) ?? []).filter((holder) => this.isCallable(holder)), ...this.spreadWith(name)];
      this.called.set(name, found);
    }
    return found;
  }

  /** The objects that have a member of the name from another one that they take in, each with the block of that member */
  // @implements FINGERPRINT-8
  private spreadWith(name: string): Holder[] {
    return this.spreads.flatMap(({ node, block }) => {
      const property = this.checker.getPropertyOfType(this.checker.getTypeAtLocation(node), name);
      if (property === undefined || !this.callable(this.checker.getTypeOfSymbol(property))) return [];
      return [block, ...this.blocksOf(property)].map((each) => ({ node, member: node, block: each, isStatic: false }));
    });
  }

  /** Whether the member is a method, an accessor, or a value that can be called or whose type is not known */
  // @implements FINGERPRINT-8
  private isCallable({ member }: Holder): boolean {
    const { api } = this;
    if (api.isMethodDeclaration(member) || api.isGetAccessorDeclaration(member) || api.isSetAccessorDeclaration(member)) return true;
    if (api.isShorthandPropertyAssignment(member)) return this.callable(this.checker.getTypeAtLocation(member.name));
    const value = api.isBinaryExpression(member) ? member.right : (member as TS.PropertyDeclaration | TS.PropertyAssignment).initializer;
    return this.callable(this.checker.getTypeAtLocation(value ?? member));
  }

  // @implements FINGERPRINT-8
  private callable(type: TS.Type): boolean {
    const { Any, Unknown } = this.api.TypeFlags;
    if ((type.flags & (Any | Unknown)) !== 0) return true;
    return (type.isUnionOrIntersection() ? type.types : [type]).some((each) => each.getCallSignatures().length > 0 || each.getConstructSignatures().length > 0 || (this.checker.getBaseConstraintOfType(each)?.getCallSignatures().length ?? 0) > 0);
  }

  // ---------------------------------------------------------------------------
  // The types
  // ---------------------------------------------------------------------------

  /** A declaration with `any` for each of its type parameters; undefined when it has none, or when no such type is written for it */
  // @implements FINGERPRINT-8
  private withAny(declaration: TS.Declaration): TS.Type | undefined {
    const file = declaration.getSourceFile();
    const node = this.anyTypes.get(`${this.modules.pathOf(file)}:${declaration.getStart(file)}`);
    return node === undefined ? undefined : this.checker.getTypeFromTypeNode(node);
  }

  /** Whether a type has a parameter of the code around it in its arguments (`Store<T>`) */
  // @implements FINGERPRINT-8
  private isOpen(type: TS.Type, depth = 0): boolean {
    const { TypeFlags, ObjectFlags } = this.api;
    if ((type.flags & TypeFlags.TypeParameter) !== 0) return true;
    if (depth > 4) return false;
    if (type.isUnionOrIntersection()) return type.types.some((each) => this.isOpen(each, depth + 1));
    if (type.aliasTypeArguments?.some((each) => this.isOpen(each, depth + 1)) === true) return true;
    if ((type.flags & TypeFlags.Object) === 0 || ((type as TS.ObjectType).objectFlags & ObjectFlags.Reference) === 0) return false;
    // the last argument of a class is the type of its `this`
    const { target } = type as TS.TypeReference;
    return this.checker.getTypeArguments(type as TS.TypeReference).slice(0, target.typeParameters?.length ?? 0).some((each) => this.isOpen(each, depth + 1));
  }

  /**
   * The types that a value of the type may be of, to ask for each what stands for it: of a union each part, of a type parameter its bound, and `any` in the place of the parameters
   * of the code around it. Undefined when that is not known
   */
  // @implements FINGERPRINT-8
  private valuesOf(type: TS.Type): TS.Type[] | undefined {
    const { TypeFlags } = this.api;
    if ((type.flags & (TypeFlags.Any | TypeFlags.Unknown)) !== 0) return undefined;
    if ((type.flags & (TypeFlags.Null | TypeFlags.Undefined | TypeFlags.Void | TypeFlags.Never)) !== 0) return [];
    if (type.isUnion()) {
      const parts = type.types.map((each) => this.valuesOf(each));
      return parts.some((part) => part === undefined) ? undefined : [...new Set(parts.flatMap((part) => part!))];
    }
    if ((type.flags & TypeFlags.Instantiable) !== 0 || (type.isIntersection() && type.types.some((each) => (each.flags & TypeFlags.Instantiable) !== 0))) {
      const bound = this.checker.getBaseConstraintOfType(type);
      return bound === undefined || bound === type ? undefined : this.valuesOf(bound);
    }
    // a value of `A & B` may be put together from one of A and one of B
    if (type.isIntersection()) return [type, ...type.types.flatMap((each) => this.valuesOf(each) ?? [])];
    if (!this.isOpen(type)) return [type];
    const declarations = (type.aliasSymbol ?? type.getSymbol())?.declarations ?? [];
    const known = declarations.flatMap((declaration) => this.withAny(declaration) ?? []);
    return known.length === 0 ? undefined : known;
  }

  /** Whether a value of the type can be assigned to the other one: asked once for each pair of shapes */
  // @implements FINGERPRINT-8
  private fits(type: TS.Type, to: TS.Type): boolean {
    const [from, target] = [this.shapeOf(type), this.shapeOf(to)];
    let known = this.related.get(target);
    if (known === undefined) this.related.set(target, (known = new Map()));
    if (!known.has(from)) known.set(from, this.hasAllOf(from, target) && this.checker.isTypeAssignableTo(from, target));
    return known.get(from)!;
  }

  /**
   * Whether a type has a member of each name that the other one needs, and one at least of a type that needs none. Without them it cannot be assigned, and this is told by the names alone, much faster
   * than by the types
   */
  // @implements FINGERPRINT-8
  private hasAllOf(type: TS.Type, to: TS.Type): boolean {
    const { Object: ObjectType } = this.api.TypeFlags;
    // a function and a value of the language have members that their types do not list
    if ((type.flags & ObjectType) === 0 || (to.flags & ObjectType) === 0 || type.getCallSignatures().length > 0 || type.getConstructSignatures().length > 0) return true;
    const names = this.namesOf(type).all;
    const { all, needed, isWeak } = this.namesOf(to);
    return needed.every((name) => names.has(name)) && (!isWeak || names.size === 0 || [...all].some((name) => names.has(name)));
  }

  /** The names of the members of a type, and of those that a value of it has to have. Every object has the members of `Object` */
  // @implements FINGERPRINT-8
  private namesOf(type: TS.Type): MemberNames {
    let names = this.names.get(type);
    if (names === undefined) {
      const properties = this.checker.getPropertiesOfType(type);
      const needed = properties.filter(({ name, flags }) => (flags & this.api.SymbolFlags.Optional) === 0 && !(name in Object.prototype)).map(({ name }) => name);
      this.names.set(type, (names = { all: new Set(properties.map(({ name }) => name)), needed, isWeak: properties.length > 0 && properties.every(({ flags }) => (flags & this.api.SymbolFlags.Optional) !== 0) }));
    }
    return names;
  }

  /**
   * One type for all whose members have the same names and the very same types: what can be assigned to one of them can be to each. Many classes of a project may implement one interface,
   * and each would be compared with each
   */
  // @implements FINGERPRINT-8
  private shapeOf(type: TS.Type): TS.Type {
    let shape = this.shapes.get(type);
    if (shape === undefined) {
      const key = this.shapeKey(type);
      shape = key === undefined ? type : (this.byShape.get(key) ?? type);
      if (key !== undefined) this.byShape.set(key, shape);
      this.shapes.set(type, shape);
    }
    return shape;
  }

  /** The members of an object type with the types that they are made of; undefined for a type that is told by more than these: one that can be called, has an index or a private member, or is generic there */
  // @implements FINGERPRINT-8
  private shapeKey(type: TS.Type): string | undefined {
    const { api, checker } = this;
    if ((type.flags & api.TypeFlags.Object) === 0 || type.getCallSignatures().length > 0 || type.getConstructSignatures().length > 0 || checker.getIndexInfosOfType(type).length > 0) return undefined;
    // what can be assigned to the type of an object that is written is asked otherwise: it may have no other member
    const { FreshLiteral, JSLiteral, ObjectLiteral } = api.ObjectFlags;
    const kind = (type as TS.ObjectType).objectFlags & (FreshLiteral | JSLiteral | ObjectLiteral);
    const members: string[] = [];
    for (const property of checker.getPropertiesOfType(type)) {
      const declarations = property.declarations ?? [];
      if (declarations.length !== 1 || property.name.startsWith('__')) return undefined;
      const modifiers = (declarations[0] as { modifiers?: readonly TS.ModifierLike[] }).modifiers ?? [];
      if (modifiers.some(({ kind }) => kind === api.SyntaxKind.PrivateKeyword || kind === api.SyntaxKind.ProtectedKeyword)) return undefined;
      const own = checker.getTypeOfSymbol(property);
      const signatures = own.getCallSignatures();
      const parts = signatures.map((signature) => {
        if (signature.typeParameters !== undefined || checker.getPropertiesOfType(own).length > 0 || (signature.declaration?.type !== undefined && api.isTypePredicateNode(signature.declaration.type))) return undefined;
        const parameters = signature.parameters.map((parameter) => {
          const { questionToken, dotDotDotToken, initializer } = (parameter.valueDeclaration ?? {}) as Partial<TS.ParameterDeclaration>;
          return `${dotDotDotToken === undefined ? '' : '...'}${this.idOf(checker.getTypeOfSymbol(parameter))}${questionToken === undefined && initializer === undefined ? '' : '?'}`;
        });
        return `(${parameters.join(',')}):${this.idOf(signature.getReturnType())}`;
      });
      if (parts.includes(undefined)) return undefined;
      members.push([property.name, (property.flags & api.SymbolFlags.Optional) !== 0, (property.flags & api.SymbolFlags.Method) !== 0, signatures.length === 0 ? this.idOf(own) : parts.join('&')].join(' '));
    }
    return members.length === 0 ? undefined : `${kind} ${members.sort().join(';')}`;
  }

  // @implements FINGERPRINT-8
  private idOf(type: TS.Type): number {
    if (!this.ids.has(type)) this.ids.set(type, this.ids.size);
    return this.ids.get(type)!;
  }

  /** The holders of a name, or of any one, that may be a value of the type: one list for all types of one shape */
  // @implements FINGERPRINT-8
  private holdersFor(type: TS.Type, name: string | undefined): readonly Holder[] {
    const shape = this.shapeOf(type);
    let known = this.standing.get(shape);
    if (known === undefined) this.standing.set(shape, (known = new Map()));
    if (!known.has(name)) {
      const stands = new Map<TS.Node, boolean>();
      const nodes = this.nodesWith(shape);
      known.set(name, this.callables(name).filter((holder) => {
        if (holder.isStatic) return this.standsFor(holder, [shape]);
        if (nodes !== undefined && !nodes.has(holder.node) && !this.isUnsure(holder.node)) return false;
        if (!stands.has(holder.node)) stands.set(holder.node, this.standsFor(holder, [shape]));
        return stands.get(holder.node)!;
      }));
    }
    return known.get(name)!;
  }

  /** The classes and the objects that have the member that fewest have of those that a type needs: no other one can stand for it. Undefined when the type needs none */
  // @implements FINGERPRINT-8
  private nodesWith(type: TS.Type): ReadonlySet<Holder['node']> | undefined {
    if ((type.flags & this.api.TypeFlags.Object) === 0) return undefined;
    if (this.byMember === undefined) {
      this.byMember = new Map();
      for (const node of new Set(this.callables().map((holder) => holder.node))) {
        if (this.isUnsure(node)) continue;
        for (const name of this.namesOf(this.typeOf(node, false)).all) void (this.byMember.get(name)?.add(node) ?? this.byMember.set(name, new Set([node])));
      }
    }
    return this.namesOf(type).needed.map((name) => this.byMember!.get(name) ?? new Set<Holder['node']>()).sort((a, b) => a.size - b.size)[0];
  }

  /** Whether an instance of the class, or the object, may be a value of one of the types. One whose type is not known is */
  // @implements FINGERPRINT-8
  private standsFor({ node, isStatic }: Holder, types: readonly TS.Type[]): boolean {
    const own = this.typeOf(node, isStatic);
    // of what takes types from the code around it the names of the members are known, and nothing of what goes on from a class of no known type
    if (this.isUnsure(node)) return this.api.isBinaryExpression(node) || this.goesOnFromUnknown(node) || types.some((type) => this.hasAllOf(own, type));
    // an object that is written is refused for one more member than the type has, and a value of it is not
    // and a value that a member is put in may be of a type that has less than it will have
    return types.some((type) => this.fits(own, type) || (this.api.isObjectLiteralExpression(node) && this.hasAllOf(own, type)) || (this.api.isBinaryExpression(node) && this.fits(type, own)));
  }

  // @implements FINGERPRINT-8
  private typeOf(node: Holder['node'], isStatic: boolean): TS.Type {
    if (this.api.isObjectLiteralExpression(node)) return this.checker.getTypeAtLocation(node);
    if (this.api.isBinaryExpression(node)) return this.checker.getTypeAtLocation((node.left as TS.PropertyAccessExpression | TS.ElementAccessExpression).expression);
    // a class without a name is told by its type, which is that of an instance for a declaration, and that of the class for an expression
    const symbol = node.name !== undefined ? this.checker.getSymbolAtLocation(node.name) : this.api.isClassDeclaration(node) ? this.checker.getTypeAtLocation(node).getSymbol() : undefined;
    const ofClass = symbol === undefined ? this.checker.getTypeAtLocation(node) : this.checker.getTypeOfSymbolAtLocation(symbol, node);
    if (isStatic) return ofClass;
    return this.withAny(node) ?? (symbol === undefined ? (ofClass.getConstructSignatures()[0]?.getReturnType() ?? ofClass) : this.checker.getDeclaredTypeOfSymbol(symbol));
  }

  /** Whether the type of a class or an object is not known: it takes a type from the code around it, or its class goes on from one of no known type */
  // @implements FINGERPRINT-8
  private isUnsure(node: Holder['node']): boolean {
    const known = this.unsure.get(node);
    if (known !== undefined) return known;
    const { api } = this;
    const hasParameters = (each: TS.Node): boolean => (api.isFunctionLike(each) || api.isClassLike(each)) && ((each as TS.FunctionLikeDeclaration).typeParameters?.length ?? 0) > 0;
    let unsure = (api.isBinaryExpression(node) && this.valuesOf(this.typeOf(node, false)) === undefined) || (api.isClassLike(node) && hasParameters(node) && this.withAny(node) === undefined);
    for (let around: TS.Node | undefined = node.parent; around !== undefined && !unsure; around = around.parent) unsure = hasParameters(around);
    unsure ||= this.goesOnFromUnknown(node);
    this.unsure.set(node, unsure);
    return unsure;
  }

  /** Whether a class or an object is a value of a type by what is known of it, and not because it is not known */
  // @implements FINGERPRINT-8
  private isTold(node: Holder['node'], isStatic: boolean, type: TS.Type): boolean {
    const own = this.typeOf(node, isStatic);
    if ((own.flags & this.api.TypeFlags.Any) !== 0) return false;
    return !(this.api.isBinaryExpression(node) || this.goesOnFromUnknown(node)) || this.fits(own, type);
  }

  // @implements FINGERPRINT-8
  private goesOnFromUnknown(node: Holder['node']): boolean {
    return this.api.isClassLike(node) && this.basesOf(node).some((base) => (base.flags & this.api.TypeFlags.Any) !== 0);
  }

  // @implements FINGERPRINT-8
  private basesOf(node: TS.ClassLikeDeclaration): TS.Type[] {
    return (node.heritageClauses ?? []).flatMap(({ types }) => types.map((type) => this.checker.getTypeAtLocation(type)));
  }

  /**
   * The types that a value of one of the types may have had before it was said to be of another one (`as`, `value is T`), in the whole project: what it was then can be called too. Undefined
   * when one of them is not known: that tells nothing of a value of the very type, or of one that a type of the project goes on from. A primitive type has no member of the project
   */
  // @implements FINGERPRINT-8
  private saidOf(types: readonly TS.Type[]): TS.Type[] | undefined {
    this.claims ??= this.claimed.flatMap((node): Claim[] => {
      const [value, type] = this.api.isTypePredicateNode(node)
        ? [(node.parent as TS.SignatureDeclaration).parameters.find(({ name }) => name.getText() === node.parameterName.getText()), node.type!]
        : [node.expression, node.type];
      if (value === undefined) return [];
      const before = this.valuesOf(this.checker.getTypeAtLocation(value));
      const { Object: ObjectType, Intersection } = this.api.TypeFlags;
      const after = (this.valuesOf(this.checker.getTypeFromTypeNode(type)) ?? []).filter(({ flags }) => (flags & (ObjectType | Intersection)) !== 0);
      return after.flatMap((to): Claim[] => (before === undefined ? [{ from: undefined, to }] : before.filter((from) => from !== to && !this.fits(from, to)).map((from) => ({ from, to }))));
    });
    const from = new Set<TS.Type>();
    for (const claim of this.claims) {
      const isWide = claim.from === undefined && !this.isOfProject(claim.to);
      if (!types.some((type) => this.shapeOf(claim.to) === this.shapeOf(type) || (!isWide && this.fits(claim.to, type)))) continue;
      if (claim.from === undefined) return undefined;
      from.add(claim.from);
    }
    return [...from];
  }

  /** Whether a type is declared in the project with a name */
  // @implements FINGERPRINT-8
  private isOfProject(type: TS.Type): boolean {
    const symbol = type.aliasSymbol ?? type.getSymbol();
    return symbol !== undefined && !symbol.name.startsWith('__') && (symbol.declarations ?? []).some((declaration) => this.modules.pathOf(declaration.getSourceFile()) !== undefined);
  }

  // ---------------------------------------------------------------------------
  // The uses
  // ---------------------------------------------------------------------------

  // @implements FINGERPRINT-7, FINGERPRINT-8
  usesOf(number: number): BlockUses {
    return new BlockReader(this.api, this.checker, this.project, this.modules, number, {
      blocksOf: (symbol) => this.blocksOf(symbol), moduleOf: (symbol) => this.moduleOf(symbol), wholeModule: (path) => this.wholeModule(path), nameOf: (name) => this.nameOf(name),
      memberOf: (type, name, node) => this.memberOf(type, name, node), escapesOf: (type) => this.escapesOf(type), ofClass: (node) => this.ofClass(node), callable: (type) => this.callable(type),
      throughImports: (symbol) => this.throughImports(symbol), accessorsOf: (name) => this.callables(name).filter((holder) => this.isAccessor(holder)).map(({ block }) => block),
      tells: (type, to) => this.isOpen(type) || this.isOpen(to) || this.fits(type, to),
    }).read();
  }

  /**
   * What a member of a value may be, besides its declaration: the member of every class and object that may be the value. `name` is undefined for a member whose name is made.
   * `unknown` when the value is of no known type, so that nothing tells which
   */
  // @implements FINGERPRINT-8
  private memberOf(type: TS.Type, name: string | undefined, node: TS.Node): Members | 'unknown' {
    if (!this.isTrusted(node)) return 'unknown';
    let known = this.members.get(type);
    if (known === undefined) this.members.set(type, (known = new Map()));
    if (!known.has(name)) known.set(name, this.membersOf(type, name));
    return known.get(name)!;
  }

  // @implements FINGERPRINT-8
  private membersOf(type: TS.Type, name: string | undefined): Members | 'unknown' {
    const none: Members = { blocks: [], accessors: [] };
    const values = this.valuesOf(type);
    if (values === undefined) return 'unknown';
    const holders = this.callables(name);
    if (holders.length === 0 || values.length === 0) return none;
    const before = this.saidOf(values);
    if (before === undefined) return 'unknown';
    const lists = [...new Set([...values, ...before].map((value) => this.holdersFor(value, name)))];
    const found = lists.length === 1 ? lists[0]! : [...new Set(lists.flat())];
    let members = this.membersIn.get(found);
    if (members === undefined) this.membersIn.set(found, (members = this.toMembers(found)));
    return members;
  }

  // @implements FINGERPRINT-8
  private toMembers(found: readonly Holder[]): Members {
    return { blocks: found.map(({ block }) => block), accessors: found.filter((holder) => this.isAccessor(holder)).map(({ block }) => block) };
  }

  // @implements FINGERPRINT-8
  private isAccessor({ member }: Holder): boolean {
    return this.api.isGetAccessorDeclaration(member) || this.api.isSetAccessorDeclaration(member);
  }

  /**
   * The methods of all that goes with a value where its calls are not seen: of every class and object that may be a value of its type, and of what is in it. The type tells it, however the value is
   * written: what an object, a list, a map or a promise holds, what a function gives, and the instances of a class
   */
  // @implements FINGERPRINT-8
  private escapesOf(type: TS.Type): number[] {
    let found = this.escaping.get(type);
    if (found === undefined) {
      const seen = new Set([type]);
      const blocks = new Set<number>();
      for (const each of seen) {
        const { inside, methods } = this.goingWith(each);
        for (const one of inside) seen.add(one);
        for (const block of methods) blocks.add(block);
      }
      this.escaping.set(type, (found = [...blocks]));
    }
    return found;
  }

  /** What a value of a type has in it, and the methods of what the value may be */
  // @implements FINGERPRINT-8
  private goingWith(type: TS.Type): { inside: readonly TS.Type[]; methods: readonly number[] } {
    let known = this.within.get(type);
    if (known === undefined) {
      const { checker } = this;
      const inside: TS.Type[] = [];
      const methods: number[] = [];
      for (const value of this.valuesOf(type) ?? []) {
        if ((value.flags & this.api.TypeFlags.Object) === 0 && !value.isIntersection()) continue;
        const declarations = value.getSymbol()?.declarations ?? [];
        const isOutside = declarations.every((declaration) => this.modules.pathOf(declaration.getSourceFile()) === undefined);
        const isClass = declarations.some((declaration) => this.api.isClassLike(declaration));
        if (isOutside && ((value as TS.ObjectType).objectFlags & this.api.ObjectFlags.Reference) !== 0) inside.push(...checker.getTypeArguments(value as TS.TypeReference));
        if (!isOutside) for (const signature of [...value.getCallSignatures(), ...value.getConstructSignatures()]) inside.push(signature.getReturnType());
        // a type of the language holds nothing of the project but what its arguments tell, and a class that goes on from one comes with the methods that it has of it
        if (declarations.length === 0 || declarations.some((declaration) => this.modules.isLibrary(declaration.getSourceFile()))) continue;
        const members = checker.getPropertiesOfType(value).map((property) => checker.getTypeOfSymbol(property));
        // the fields of a class are used by its own methods, whose results go out
        inside.push(...members.filter((each) => (isClass ? each.getCallSignatures().length > 0 : !isOutside || each.getCallSignatures().length === 0)));
        // what has no known type would stand for every type that goes out, and is there with the code that writes it
        if (members.some((each) => this.callable(each))) methods.push(...this.holdersFor(value, undefined).filter(({ node, isStatic }) => (!isStatic || value.getConstructSignatures().length > 0) && this.isTold(node, isStatic, value)).map(({ block }) => block));
      }
      this.within.set(type, (known = { inside, methods }));
    }
    return known;
  }

  /** The members of a class that come with it: those that are called without their names, and those that code outside the project calls by its own type */
  // @implements FINGERPRINT-8
  private ofClass(node: TS.ClassLikeDeclaration): number[] {
    const { api } = this;
    const file = node.getSourceFile();
    const path = this.modules.pathOf(file)!;
    const outside = new Set<string>();
    let all = (api.getDecorators(node as TS.ClassDeclaration)?.length ?? 0) > 0;
    for (const base of this.basesOf(node)) {
      all ||= (base.flags & api.TypeFlags.Any) !== 0;
      for (const property of base.getProperties()) if (!(property.declarations ?? []).some((declaration) => this.modules.pathOf(declaration.getSourceFile()) !== undefined)) outside.add(property.name);
    }
    return node.members.flatMap((member) => {
      const name = api.isConstructorDeclaration(member) ? 'constructor' : member.name === undefined ? '' : this.nameOf(member.name)!;
      const isCalled = all || CALLED_UNNAMED.has(name) || name.startsWith('[') || outside.has(name) || api.isGetAccessorDeclaration(member) || api.isSetAccessorDeclaration(member) ||
        (api.canHaveDecorators(member) && (api.getDecorators(member)?.length ?? 0) > 0);
      return isCalled ? (this.blockAt(path, member.getStart(file)) ?? []) : [];
    });
  }

  /** Whether the types of the statement around the node hold: its errors are told, so that what does not fit them is known. They are not in JavaScript that is not checked, and where a comment tells to ignore them */
  // @implements FINGERPRINT-8
  private isTrusted(node: TS.Node): boolean {
    const file = node.getSourceFile();
    if (!this.modules.isChecked(file)) return false;
    if (!this.distrusted.has(file)) {
      const lines = new Set<number>();
      file.text.split('\n').forEach((text, index, all) => {
        if (!/(?:\/\/|\/\*|\*|\{\s*\/\*)\s*@ts-(?:ignore|expect-error)(?![\w-])/.test(text)) return;
        let next = index + 1;
        while (/^\s*(?:\/\/.*)?$/.test(all[next] ?? '-')) next++;
        lines.add(next);
      });
      this.distrusted.set(file, /^\s*(?:\/\/|\/\*)\s*@ts-nocheck(?![\w-])/m.test(file.text.slice(0, file.statements[0]?.getStart(file) ?? 0)) ? undefined : lines);
    }
    const lines = this.distrusted.get(file);
    if (lines === undefined) return false;
    if (lines.size === 0) return true;
    const lineOf = (each: TS.Node): number => file.getLineAndCharacterOfPosition(each.getStart(file)).line;
    let statement = node;
    while (statement.parent !== undefined && !this.api.isStatement(statement)) statement = statement.parent;
    return !lines.has(lineOf(node)) && !lines.has(lineOf(statement));
  }

  // @implements FINGERPRINT-7, FINGERPRINT-8
  loadOf(path: string): LoadUses {
    const { api } = this;
    const file = this.modules.sourceOf(path);
    const loads: string[] = [];
    const uses: Use[] = [];
    const undecided: LoadUses['undecided'] = [];
    if (file === undefined) return { loads, uses, undecided };
    if (file.isDeclarationFile) uses.push(...this.codeOfTypes(path, file));
    const length = this.project.sources.get(path)!.content.length;
    const lineOf = (node: TS.Node): number => file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
    const load = (specifier: TS.StringLiteralLike, statement: TS.Node, isType: boolean): void => {
      const module = this.modules.resolve(path, specifier.text, specifier);
      if ('file' in module) {
        if (isType) return;
        if (this.project.sources.has(module.file)) loads.push(module.file);
        else uses.push({ files: [module.file] });
      } else if (module.is === 'outside') undecided.push({ line: lineOf(statement), what: 'read' });
      else uses.push(...unresolved(module, lineOf(statement)));
    };
    for (const statement of file.statements) {
      if (statement.getStart(file) >= length) break;
      if (api.isImportDeclaration(statement) && api.isStringLiteral(statement.moduleSpecifier)) {
        const clause = statement.importClause;
        const named = clause?.namedBindings;
        load(statement.moduleSpecifier, statement, clause !== undefined && (clause.isTypeOnly || (clause.name === undefined && named !== undefined && api.isNamedImports(named) && named.elements.length > 0 && named.elements.every((each) => each.isTypeOnly))));
      } else if (api.isExportDeclaration(statement) && statement.moduleSpecifier !== undefined && api.isStringLiteral(statement.moduleSpecifier)) load(statement.moduleSpecifier, statement, statement.isTypeOnly);
      else if (api.isImportEqualsDeclaration(statement) && api.isExternalModuleReference(statement.moduleReference) && api.isStringLiteral(statement.moduleReference.expression)) load(statement.moduleReference.expression, statement, statement.isTypeOnly);
      else if (this.runsOnLoad(statement)) uses.push({ blocks: this.at(path, statement.getStart(file)) });
    }
    return { loads, uses, undecided };
  }

  /** What runs for a file that holds types only: the script beside it, or, when it has values and their script is not found, all of the project */
  // @implements FINGERPRINT-7, FINGERPRINT-8
  private codeOfTypes(path: string, file: TS.SourceFile): Use[] {
    const script = this.modules.scriptOf(path);
    if (script !== undefined) return [this.wholeModule(script)];
    const module = this.checker.getSymbolAtLocation(file);
    const hasValues = module !== undefined && this.checker.getExportsOfModule(module).some((each) => ((this.throughImports(each)?.flags ?? 0) & this.api.SymbolFlags.Value) !== 0);
    return hasValues ? [{ all: true, widened: { to: 'all', by: 'import-missing', line: 1 } }] : [];
  }

  // @implements FINGERPRINT-7
  private at(path: string, offset: number): number[] {
    const block = this.blockAt(path, offset);
    return block === undefined || this.project.blocks[block]!.kind === 'test' ? [] : [block];
  }

  /** Whether an outermost statement does something when its file is loaded: a statement, a variable or an export whose first value is made by a call, and a class with a decorator or a static part */
  // @implements FINGERPRINT-7
  private runsOnLoad(statement: TS.Statement): boolean {
    const { api } = this;
    const calls = (node: TS.Node): boolean =>
      api.isCallExpression(node) || api.isNewExpression(node) || api.isTaggedTemplateExpression(node) || api.isAwaitExpression(node) || (!api.isFunctionLike(node) && !api.isClassLike(node) && (api.forEachChild(node, calls) ?? false));
    if (api.isVariableStatement(statement)) return statement.declarationList.declarations.some(({ initializer }) => initializer !== undefined && calls(initializer));
    if (api.isExportAssignment(statement)) return calls(statement.expression);
    if (api.isClassDeclaration(statement)) {
      const decorated = (node: TS.HasDecorators): boolean => (api.getDecorators(node)?.length ?? 0) > 0;
      return decorated(statement) || statement.members.some((member) => api.isClassStaticBlockDeclaration(member) || (api.canHaveDecorators(member) && decorated(member)) ||
        (api.isPropertyDeclaration(member) && (member.modifiers ?? []).some(({ kind }) => kind === api.SyntaxKind.StaticKeyword)));
    }
    return !(api.isFunctionDeclaration(statement) || api.isInterfaceDeclaration(statement) || api.isTypeAliasDeclaration(statement) || api.isEnumDeclaration(statement) || api.isModuleDeclaration(statement) ||
      api.isExportDeclaration(statement) || api.isImportEqualsDeclaration(statement) || api.isNamespaceExportDeclaration(statement) || api.isEmptyStatement(statement));
  }
}

/** A module of Node.js whose functions make, read or run a path, also by the name of a package that has the same functions */
// @implements FINGERPRINT-8
function systemModule(name: string): SystemFunction | undefined {
  const module = name.replace(/^node:/, '').replace(/^(?:graceful-fs|fs-extra)$/, 'fs').replace(/^path\/(?:posix|win32)$/, 'path');
  return SYSTEM.has(module) ? { module, name: '' } : undefined;
}

/** A member of a module of Node.js: a function of it, or one of its parts that have the functions of a module */
// @implements FINGERPRINT-8
function memberOfSystem(of: SystemFunction | undefined, name: string): SystemFunction | undefined {
  if (of === undefined || of.name !== '' || name === 'default' || name === 'posix' || name === 'win32') return of;
  return name === 'promises' ? { module: 'fs/promises', name: '' } : { ...of, name };
}

/** The use of an import that leads to no file of the project; a package that is not installed is an error, as the types would be others after the installation */
// @implements FINGERPRINT-8
function unresolved(module: Exclude<Resolved, { file: string }>, line: number): Use[] {
  if (module.is === 'absent') throw new PremiseError(`The package ${module.name} is imported and is not in node_modules, so the types do not tell what the code calls: install the packages first (npm ci)`);
  return module.is === 'package' || module.is === 'outside' ? [] : [{ all: true, widened: { to: 'all', by: module.is === 'build' ? 'build-output' : 'import-missing', line } }];
}

/** The blocks of what a member may be, and those of them that run when it is only read */
// @implements FINGERPRINT-8
interface Members {
  blocks: number[];
  accessors: number[];
}

/** What a block asks of the types */
// @implements FINGERPRINT-7, FINGERPRINT-8
interface Types {
  blocksOf: (symbol: TS.Symbol | undefined) => number[];
  throughImports: (symbol: TS.Symbol | undefined) => TS.Symbol | undefined;
  moduleOf: (symbol: TS.Symbol | undefined) => string | undefined;
  wholeModule: (path: string) => Use;
  nameOf: (name: TS.PropertyName | TS.Expression) => string | undefined;
  memberOf: (type: TS.Type, name: string | undefined, node: TS.Node) => Members | 'unknown';
  escapesOf: (type: TS.Type) => number[];
  ofClass: (node: TS.ClassLikeDeclaration) => number[];
  callable: (type: TS.Type) => boolean;
  accessorsOf: (name: string) => number[];
  /** Whether the type of what takes a value tells what the value may be: a value that does not fit it is there all the same */
  tells: (type: TS.Type, to: TS.Type) => boolean;
}

/** Reads the nodes of one block */
// @implements FINGERPRINT-7, FINGERPRINT-8
class BlockReader {
  // @implements FINGERPRINT-7
  private readonly found: BlockUses = { uses: [], names: [], paths: [], undecided: [] };
  // @implements FINGERPRINT-7
  private readonly blocks = new Set<number>();
  // @implements FINGERPRINT-7
  private readonly path: string;
  // @implements FINGERPRINT-7
  private readonly file: TS.SourceFile;
  /** Where the blocks inside this one begin (the methods of a class): they are read by themselves */
  // @implements FINGERPRINT-7
  private readonly inner = new Map<number, number>();

  // @implements FINGERPRINT-7
  constructor(
    private readonly api: TypeScript, private readonly checker: TS.TypeChecker, private readonly project: ProjectBlocks, private readonly modules: Modules, private readonly number: number,
    private readonly types: Types,
  ) {
    const own = project.blocks[number]!;
    this.path = own.path;
    this.file = modules.sourceOf(own.path)!;
    for (const index of project.ofFile.get(own.path)!) {
      const { start, end } = project.blocks[index]!;
      if (index !== number && start >= own.start && end <= own.end) this.inner.set(start, end);
    }
  }

  // @implements FINGERPRINT-7
  read(): BlockUses {
    const { start, end } = this.project.blocks[this.number]!;
    const into = (node: TS.Node): void => {
      if (node.getEnd() <= start || node.pos >= end) return;
      const from = node.getStart(this.file);
      if (from >= start && node.getEnd() <= end) this.visit(node);
      // the class around a method comes with it
      else {
        if (this.api.isClassLike(node)) this.use(this.project.ofFile.get(this.path)!.filter((index) => this.project.blocks[index]!.start === from));
        this.api.forEachChild(node, into);
      }
    };
    for (const statement of this.file.statements) into(statement);
    this.blocks.delete(this.number);
    this.found.uses.push({ blocks: [...this.blocks] });
    return this.found;
  }

  // @implements FINGERPRINT-7
  private use(blocks: readonly number[]): void {
    // a long list is that of many, which the graph follows once
    if (blocks.length > 8) this.found.uses.push({ blocks });
    else for (const block of blocks) this.blocks.add(block);
  }

  // @implements FINGERPRINT-8
  private widen(to: WidenedTo, by: WidenedBy, node: TS.Node, use: Omit<Use, 'widened'>): void {
    this.found.uses.push({ ...use, widened: { to, by, line: this.lineOf(node) } });
  }

  // @implements FINGERPRINT-7
  private lineOf(node: TS.Node): number {
    return this.file.getLineAndCharacterOfPosition(node.getStart(this.file)).line + 1;
  }

  // @implements FINGERPRINT-7, FINGERPRINT-8
  private visit(node: TS.Node): void {
    const { api } = this;
    const inner = this.inner.get(node.getStart(this.file));
    if (inner === node.getEnd()) return;
    if (api.isIdentifier(node)) return this.name(node);
    if (this.inModuleName && (api.isStringLiteralLike(node) || api.isTemplateExpression(node))) return;
    if (api.isLiteralTypeNode(node)) return;
    if (api.isStringLiteralLike(node)) return this.text(node);
    if (api.isTemplateExpression(node)) for (const { text } of [node.head, ...node.templateSpans.map(({ literal }) => literal)]) this.found.paths.push({ text, line: this.lineOf(node) });
    if (api.isPropertyAccessExpression(node)) {
      this.member(node.expression, node.name, node);
      return this.visit(node.expression);
    }
    if (api.isElementAccessExpression(node)) {
      this.element(node);
      // a written name is that of the member only
      return api.isStringLiteralLike(node.argumentExpression) ? this.visit(node.expression) : api.forEachChild(node, (child) => this.visit(child));
    }
    if (api.isBindingElement(node)) this.binding(node);
    else if (api.isCallExpression(node) || api.isNewExpression(node)) this.call(node);
    else if (api.isImportTypeNode(node)) this.importType(node);
    else if (api.isBinaryExpression(node) && node.operatorToken.kind === api.SyntaxKind.EqualsToken) this.assignment(node);
    else if (api.isClassLike(node)) this.use(this.types.ofClass(node));
    else if ((api.isVariableDeclaration(node) || api.isPropertyDeclaration(node) || api.isParameter(node)) && node.initializer !== undefined && node.type !== undefined) this.given(node.initializer, this.checker.getTypeFromTypeNode(node.type));
    else if (api.isAsExpression(node) || api.isTypeAssertionExpression(node)) this.given(node.expression, this.checker.getTypeFromTypeNode(node.type), true);
    else if (api.isReturnStatement(node) && node.expression !== undefined) this.given(node.expression, this.checker.getContextualType(node.expression));
    else if (api.isArrowFunction(node) && !api.isBlock(node.body)) this.given(node.body, this.checker.getContextualType(node.body));
    else if (api.isJsxOpeningLikeElement(node)) this.jsx(node);
    else if (api.isTaggedTemplateExpression(node) && api.isTemplateExpression(node.template)) this.handOver(node, node.template.templateSpans.map(({ expression }) => expression));
    const wasIn = this.inModuleName;
    this.inModuleName ||= api.isCallExpression(node) && this.isLoad(node);
    api.forEachChild(node, (child) => this.visit(child));
    this.inModuleName = wasIn;
  }

  /** True in the arguments of `import(…)`, whose texts are parts of the name of a module */
  // @implements FINGERPRINT-7
  private inModuleName = false;

  // @implements FINGERPRINT-7
  private isLoad({ expression }: TS.CallExpression | TS.NewExpression): boolean {
    return expression.kind === this.api.SyntaxKind.ImportKeyword || (this.api.isIdentifier(expression) && expression.text === 'require');
  }

  /** A name: of a declaration, of a module or of a member of a type */
  // @implements FINGERPRINT-7
  private name(node: TS.Identifier): void {
    const { api, checker } = this;
    const { parent } = node;
    const symbol = api.isShorthandPropertyAssignment(parent) && parent.name === node ? checker.getShorthandAssignmentValueSymbol(parent) : checker.getSymbolAtLocation(node);
    const module = this.types.moduleOf(symbol);
    if (module === undefined) {
      if (symbol !== undefined && (symbol.flags & api.SymbolFlags.Alias) !== 0 && this.types.throughImports(symbol)?.declarations === undefined) this.unknownImport(symbol, node);
      // a name of no file that this one imports may be that of another script
      if (symbol === undefined) this.found.names.push(node.text);
      return this.use(this.types.blocksOf(symbol));
    }
    // `a.f` is the member that the property access has, and `a.T` in a type that of its right side
    if ((api.isQualifiedName(parent) && parent.left === node) || (api.isPropertyAccessExpression(parent) && parent.expression === node)) return;
    if (api.isElementAccessExpression(parent) && parent.expression === node && api.isStringLiteralLike(parent.argumentExpression)) return;
    this.widen('file', 'namespace-value', node, this.types.wholeModule(module));
  }

  /** A name that the module it is imported from does not have, by what the types tell: all of the file may be behind it */
  // @implements FINGERPRINT-8
  private unknownImport(symbol: TS.Symbol, node: TS.Node): void {
    let declaration: TS.Node | undefined = symbol.declarations?.[0];
    while (declaration !== undefined && !this.api.isImportDeclaration(declaration)) declaration = declaration.parent;
    if (declaration === undefined || !this.api.isStringLiteral(declaration.moduleSpecifier)) return;
    const module = this.modules.resolve(this.path, declaration.moduleSpecifier.text, declaration.moduleSpecifier);
    if ('file' in module && this.project.sources.has(module.file)) this.widen('file', 'import-missing', node, this.types.wholeModule(module.file));
  }

  /** A string: the name of a declaration, a path, or a module as a tool takes it (`vi.mock('./a')`) */
  // @implements FINGERPRINT-7
  private text(node: TS.StringLiteralLike): void {
    this.found.names.push(node.text);
    this.found.paths.push({ text: node.text, line: this.lineOf(node) });
    if (!/^\.\.?\/\S+$/.test(node.text)) return;
    this.mocked(node.text);
  }

  /** A member with a written name of a value */
  // @implements FINGERPRINT-7, FINGERPRINT-8
  private member(value: TS.Expression, name: TS.Node, node: TS.Node): void {
    const module = this.types.moduleOf(this.checker.getSymbolAtLocation(value));
    const symbol = this.checker.getSymbolAtLocation(name);
    if (module !== undefined) {
      const blocks = this.types.blocksOf(symbol);
      if (blocks.length > 0) return this.use(blocks);
      const inside = this.types.moduleOf(symbol);
      return inside === undefined ? this.widen('file', 'namespace-value', node, this.types.wholeModule(module)) : undefined;
    }
    this.use(this.types.blocksOf(symbol));
    this.memberOf({ type: this.checker.getTypeAtLocation(value), name: (name as TS.StringLiteralLike).text, node: name, own: this.checker.getTypeAtLocation(node), symbol, isWritten: this.isWritten(node) });
  }

  /**
   * The members of what a value may be. One whose type is known and cannot be called is read or written, and runs no code but that of an accessor. Where nothing at all is found to be called, not even
   * outside the project, the types do not tell what is: every declaration of the name is taken
   */
  // @implements FINGERPRINT-8
  private memberOf({ type, name, node, own, symbol, isWritten = false }: { type: TS.Type; name: string; node: TS.Node; own: TS.Type; symbol: TS.Symbol | undefined; isWritten?: boolean }): void {
    const members = this.types.memberOf(type, name, node);
    const isCalled = !isWritten && (symbol === undefined || this.types.callable(own));
    if (members === 'unknown' || (isCalled && members.blocks.length === 0 && !this.hasCode(symbol))) this.widen('name', 'receiver-unknown', node, isWritten ? { blocks: this.types.accessorsOf(name) } : { name });
    else this.use(isCalled ? members.blocks : members.accessors);
  }

  /** Whether a declaration of a member has the code of it, or is of a package or the language: one of an interface has not */
  // @implements FINGERPRINT-8
  private hasCode(symbol: TS.Symbol | undefined): boolean {
    const { api } = this;
    return (symbol?.declarations ?? []).some((declaration) => this.modules.pathOf(declaration.getSourceFile()) === undefined || !(api.isPropertySignature(declaration) || api.isMethodSignature(declaration) ||
      ((api.isMethodDeclaration(declaration) || api.isPropertyDeclaration(declaration)) && (declaration as { body?: TS.Node; initializer?: TS.Node }).body === undefined && (declaration as { initializer?: TS.Node }).initializer === undefined)));
  }

  // @implements FINGERPRINT-8
  private isWritten(node: TS.Node): boolean {
    const { parent } = node;
    return this.api.isBinaryExpression(parent) && parent.left === node && parent.operatorToken.kind === this.api.SyntaxKind.EqualsToken;
  }

  /** `x[name]`: a written name is that of a member, and with a made one each member may be meant when it can be called */
  // @implements FINGERPRINT-8
  private element(node: TS.ElementAccessExpression): void {
    const { api, checker } = this;
    const argument = node.argumentExpression;
    if (api.isStringLiteralLike(argument)) return this.member(node.expression, argument, node);
    if (api.isNumericLiteral(argument) || this.isWritten(node)) return;
    const module = this.types.moduleOf(checker.getSymbolAtLocation(node.expression));
    // the module is a value here, which its name tells
    if (module !== undefined) return;
    const { parent } = node;
    const isCalled = (api.isCallExpression(parent) || api.isNewExpression(parent)) && parent.expression === node;
    const own = checker.getTypeAtLocation(node);
    if (!isCalled && ((own.flags & (api.TypeFlags.Any | api.TypeFlags.Unknown)) !== 0 || !this.types.callable(own))) return;
    const members = this.types.memberOf(checker.getTypeAtLocation(node.expression), undefined, node);
    if (members === 'unknown') this.widen('all', 'member-unknown', node, { all: true });
    else this.widen('name', 'member-unknown', node, { blocks: members.blocks });
  }

  /** `const { run } = value` */
  // @implements FINGERPRINT-8
  private binding(node: TS.BindingElement): void {
    const { api, checker } = this;
    if (!api.isObjectBindingPattern(node.parent) || node.dotDotDotToken !== undefined) return;
    // the module as a whole is used by its call
    const from = (node.parent.parent as TS.VariableDeclaration).initializer;
    if (from !== undefined && api.isCallExpression(from) && this.isLoad(from)) return;
    const name = node.propertyName ?? node.name;
    const text = api.isIdentifier(name) || api.isStringLiteralLike(name) ? name.text : undefined;
    if (text === undefined) return;
    const type = checker.getTypeAtLocation(node.parent);
    const symbol = checker.getPropertyOfType(type, text);
    this.use(this.types.blocksOf(symbol));
    this.memberOf({ type, name: text, node: name, own: checker.getTypeAtLocation(node), symbol });
  }

  // @implements FINGERPRINT-7, FINGERPRINT-8
  private call(node: TS.CallExpression | TS.NewExpression): void {
    const { api, checker } = this;
    const callee = node.expression;
    const args = node.arguments ?? [];
    this.pathsOf(node, args);
    const told = args[0] !== undefined && api.isCallExpression(args[0]) && this.isLoad(args[0]) ? args[0].arguments[0] : args[0];
    if (this.isOfTestTool(callee) && told !== undefined && api.isStringLiteralLike(told)) this.mocked(told.text);
    const isGlobal = api.isIdentifier(callee) && this.types.blocksOf(checker.getSymbolAtLocation(callee)).length === 0;
    if (this.isLoad(node)) return this.loads(node, args[0]);
    if (isGlobal && (callee.text === 'eval' || callee.text === 'Function')) this.widen('all', 'evaluated', node, { all: true });

    this.handOver(node, args);
  }

  /** The values that a call, an element of JSX or a template with a function hands over: to what is outside the project, or to what takes them by a type */
  // @implements FINGERPRINT-8
  private handOver(node: TS.CallLikeExpression, values: readonly TS.Expression[]): void {
    if (values.length === 0) return;
    const declaration = this.checker.getResolvedSignature(node)?.declaration;
    const isOutside = declaration === undefined || this.modules.pathOf(declaration.getSourceFile()) === undefined;
    for (const value of values) {
      if (isOutside) this.escape(value);
      else this.given(value, this.checker.getContextualType(value));
    }
  }

  /** `import(…)` and `require(…)` */
  // @implements FINGERPRINT-7, FINGERPRINT-8
  private loads(node: TS.CallExpression | TS.NewExpression, module: TS.Expression | undefined): void {
    const { api } = this;
    if (module !== undefined && api.isStringLiteralLike(module)) {
      const found = this.modules.resolve(this.path, module.text, module);
      this.found.uses.push(...('file' in found ? [this.types.wholeModule(found.file)] : unresolved(found, this.lineOf(node))));
      return;
    }
    let first: TS.Expression | undefined = module;
    while (first !== undefined && api.isBinaryExpression(first)) first = first.left;
    const head = first === undefined ? '' : api.isTemplateExpression(first) ? first.head.text : api.isStringLiteralLike(first) ? first.text : '';
    const folder = head.startsWith('.') ? posix.join(posix.dirname(this.path), head.slice(0, head.lastIndexOf('/') + 1)).replace(/\/$/, '') : '';
    if (folder === '' || folder === '.' || folder.startsWith('..')) this.widen('all', 'import-unknown', node, { all: true });
    else this.widen('folder', 'import-unknown', node, { files: this.project.below(folder) });
  }

  /**
   * The paths of a call. What makes, reads or runs a path is told by the module of the function, and not by its name. Whether a file is found by what is written of the path is told by the graph, and a
   * place where none is found is one that is not decided
   */
  // @implements FINGERPRINT-7, FINGERPRINT-8
  private pathsOf(node: TS.CallExpression | TS.NewExpression, args: readonly TS.Expression[]): void {
    const { api } = this;
    const line = this.lineOf(node);
    const called = this.systemFunction(node.expression);
    // of any other function, the strings that follow one another are the parts of a path
    if (called === undefined) return void this.found.paths.push(...(args.filter((arg) => api.isStringLiteralLike(arg)).length > 1 ? [this.writtenPath(this.joined(args), line)] : []));
    if (called.module === 'path' || called.module === 'url') return void this.found.paths.push(this.writtenPath(this.textOf(node), line));
    const isRead = called.module === 'fs' || called.module === 'fs/promises';
    if (isRead) {
      if (args[0] !== undefined) this.found.paths.push(this.writtenPath(this.textOf(args[0]), line, WRITES.test(called.name) ? undefined : 'read'));
      return;
    }
    // a process: its command, and each text that it is given
    const command = args[0] === undefined ? undefined : this.textOf(args[0]);
    if (command !== undefined && command.text.split(MADE).every((part) => /^[\s/]*$/.test(part))) this.found.undecided.push({ line, what: 'process' });
    // and its script: the first of its arguments that is no option
    const script = args[1] !== undefined && api.isArrayLiteralExpression(args[1]) ? args[1].elements.map((element) => this.textOf(element)).find(({ text }) => !text.startsWith('-')) : undefined;
    if (script !== undefined) this.found.paths.push(this.writtenPath(script, line, 'process'));
    const each = (value: TS.Node): void => {
      if (api.isArrayLiteralExpression(value)) value.elements.forEach(each);
      else if (api.isObjectLiteralExpression(value)) value.properties.forEach((property) => { if (api.isPropertyAssignment(property)) each(property.initializer); });
      else this.found.paths.push(this.writtenPath(this.textOf(value as TS.Expression), line));
    };
    args.forEach(each);
  }

  /** The text of a path up to the part of it that is in a variable, as a path also when it is one word */
  // @implements FINGERPRINT-7, FINGERPRINT-8
  private writtenPath({ text, folder }: { text: string; folder?: string }, line: number, what?: Undecided['what']): WrittenPath {
    const begins = !text.startsWith(MADE);
    // a path that begins with a variable goes on after its first `/`
    const rest = begins ? text : text.replace(new RegExp(`^${MADE}+(?:/|$)`), '');
    const made = rest.indexOf(MADE);
    const known = made < 0 ? rest : rest.slice(0, rest.lastIndexOf('/', made) + 1);
    const isMade = !begins || made >= 0;
    return { text: `./${known}`, line, ...(folder === undefined ? {} : { folder }), ...(what !== undefined && isMade ? { asks: { what, begins } } : {}) };
  }

  // @implements FINGERPRINT-7
  private joined(args: readonly TS.Expression[], depth = 0): { text: string; folder?: string } {
    const parts = args.map((arg) => this.textOf(arg, depth + 1));
    const folder = parts.find((part) => part.folder !== undefined)?.folder;
    return { text: parts.map(({ text }) => text).join('/'), ...(folder === undefined ? {} : { folder }) };
  }

  /**
   * The text that an expression gives, with `MADE` for each part that is not written: of strings that are put together, of a function that makes a path, and of a constant, whose folder is that of its file. The
   * folder of the file and that of the process are `.`, as each path is read from both
   */
  // @implements FINGERPRINT-7
  private textOf(node: TS.Node, depth = 0): { text: string; folder?: string } {
    const { api, checker } = this;
    if (depth > 12) return { text: MADE };
    if (api.isStringLiteralLike(node)) return { text: node.text };
    if (api.isParenthesizedExpression(node) || api.isAsExpression(node)) return this.textOf(node.expression, depth + 1);
    if (api.isTemplateExpression(node) || (api.isBinaryExpression(node) && node.operatorToken.kind === api.SyntaxKind.PlusToken)) {
      const parts = api.isTemplateExpression(node) ? [{ text: node.head.text }, ...node.templateSpans.flatMap(({ expression, literal }) => [this.textOf(expression, depth + 1), { text: literal.text }])] : [this.textOf(node.left, depth + 1), this.textOf(node.right, depth + 1)];
      const folder = parts.find((part): part is { text: string; folder: string } => 'folder' in part)?.folder;
      return { text: parts.map(({ text }) => text).join(''), ...(folder === undefined ? {} : { folder }) };
    }
    const own = node.getText();
    if (/^(?:__dirname|import\.meta\.dirname|process\.cwd\(\))$/.test(own)) return { text: '.' };
    if (/^(?:__filename|import\.meta\.(?:filename|url))$/.test(own)) return { text: './_' };
    if (api.isCallExpression(node) || api.isNewExpression(node)) {
      const called = this.systemFunction(node.expression);
      const args = node.arguments ?? [];
      if (called?.module === 'url') return args[0] === undefined ? { text: MADE } : this.textOf(args[0], depth + 1);
      if (called?.module === 'path' && called.name === 'dirname') return { ...this.joined(args, depth), text: `${this.joined(args, depth).text}/..` };
      return called?.module === 'path' ? this.joined(args, depth) : { text: MADE };
    }
    const name = api.isPropertyAccessExpression(node) ? node.name : node;
    if (!api.isIdentifier(name)) return { text: MADE };
    const declaration = this.types.throughImports(checker.getSymbolAtLocation(name))?.declarations?.[0];
    const path = declaration === undefined ? undefined : this.modules.pathOf(declaration.getSourceFile());
    if (path === undefined || !(api.isVariableDeclaration(declaration!) || api.isParameter(declaration!) || api.isPropertyAssignment(declaration!)) || declaration.initializer === undefined) return { text: MADE };
    const value = { folder: posix.dirname(path), ...this.textOf(declaration.initializer, depth + 1) };
    if (api.isPropertyAssignment(declaration!) || (declaration!.parent.flags & api.NodeFlags.Const) !== 0) return value;
    // a parameter, and a variable that is not constant, may have another value by then: this one is taken, and the path is not known
    this.found.paths.push(this.writtenPath(value, this.lineOf(node)));
    return { text: MADE };
  }

  /**
   * The function of a module of Node.js that an expression is, or the module itself (without a name): by an import, by `require`, by a member, as a global, or by another name that one of these has
   * (`const { readFile } = fs.promises`), also when it gives a promise or is bound (`promisify(exec)`)
   */
  // @implements FINGERPRINT-7, FINGERPRINT-8
  private systemFunction(node: TS.Expression, depth = 0): SystemFunction | undefined {
    const { api, checker } = this;
    if (depth > 12) return undefined;
    if (api.isAwaitExpression(node) || api.isParenthesizedExpression(node) || api.isAsExpression(node)) return this.systemFunction(node.expression, depth + 1);
    if (api.isPropertyAccessExpression(node)) return memberOfSystem(this.systemFunction(node.expression, depth + 1), node.name.text);
    if (api.isCallExpression(node)) {
      const [first] = node.arguments;
      if (this.isLoad(node)) return first !== undefined && api.isStringLiteralLike(first) ? systemModule(first.text) : undefined;
      const { expression: callee } = node;
      const called = api.isPropertyAccessExpression(callee) ? callee.name.text : api.isIdentifier(callee) ? callee.text : '';
      if (called === 'bind' && api.isPropertyAccessExpression(callee)) return this.systemFunction(callee.expression, depth + 1);
      return called === 'promisify' && first !== undefined ? this.systemFunction(first, depth + 1) : undefined;
    }
    if (!api.isIdentifier(node)) return undefined;
    const symbol = checker.getSymbolAtLocation(node);
    // a name of the project that another file gives on, or that of the import itself when it is of a package
    const declaration = this.types.throughImports(symbol)?.declarations?.[0] ?? symbol?.declarations?.[0];
    const imported = symbol?.declarations?.[0];
    let statement: TS.Node | undefined = imported;
    while (statement !== undefined && !api.isImportDeclaration(statement)) statement = statement.parent;
    const module = statement !== undefined && api.isStringLiteral(statement.moduleSpecifier) ? systemModule(statement.moduleSpecifier.text) : undefined;
    if (module !== undefined) return api.isImportSpecifier(imported!) ? memberOfSystem(module, (imported.propertyName ?? imported.name).text) : module;
    if (declaration === undefined || this.modules.pathOf(declaration.getSourceFile()) === undefined) return node.text === 'URL' ? { module: 'url', name: 'URL' } : node.text === 'Worker' ? { module: 'worker_threads', name: 'Worker' } : undefined;
    if (api.isBindingElement(declaration)) return memberOfSystem(this.valueBound(declaration, depth), (declaration.propertyName ?? declaration.name).getText());
    return api.isVariableDeclaration(declaration) && declaration.initializer !== undefined ? this.systemFunction(declaration.initializer, depth + 1) : undefined;
  }

  /** What an element of `const { … } = value` is taken out of, also when that is itself taken out of another one */
  // @implements FINGERPRINT-7, FINGERPRINT-8
  private valueBound(node: TS.BindingElement, depth: number): SystemFunction | undefined {
    const { parent } = node.parent;
    if (this.api.isBindingElement(parent)) return memberOfSystem(this.valueBound(parent, depth), (parent.propertyName ?? parent.name).getText());
    return this.api.isVariableDeclaration(parent) && parent.initializer !== undefined ? this.systemFunction(parent.initializer, depth + 1) : undefined;
  }

  /** Whether a function is one of the object of the test tool that takes the place of modules (`vi`, `jest`, `mock`): it takes the name of a module of any form */
  // @implements FINGERPRINT-7
  private isOfTestTool(callee: TS.Expression): boolean {
    return this.api.isPropertyAccessExpression(callee) && this.api.isIdentifier(callee.expression) && /^(?:vi|vitest|jest|mock)$/.test(callee.expression.text);
  }

  /** A module that a string names and no import, as a test tool is told of it: the module, and its mock, which the tool takes by its place in `__mocks__` beside the module, or in the root for a package */
  // @implements FINGERPRINT-7
  private mocked(name: string): void {
    const module = this.modules.resolve(this.path, name);
    if ('file' in module) this.found.uses.push(this.types.wholeModule(module.file));
    const place = ('file' in module ? posix.join(posix.dirname(module.file), '__mocks__', posix.basename(module.file)) : `__mocks__/${name.replace(/^node:/, '')}`).replace(/\.\w+$/, '');
    for (const path of this.project.below(posix.dirname(place))) if (path.replace(/\.\w+$/, '') === place) this.found.uses.push(this.project.sources.has(path) ? this.types.wholeModule(path) : { files: [path] });
  }

  /** A value that is given to what has a type which does not tell it: one that says nothing (`any`), or one that the value does not fit. Any of its methods may be called there */
  // @implements FINGERPRINT-8
  private given(value: TS.Expression, to: TS.Type | undefined, isSaid = false): void {
    const { Any, Never, Unknown } = this.api.TypeFlags;
    if (to === undefined) return;
    // a value that is said to be of a type is followed from there by what it was
    if ((to.flags & (Any | Never | Unknown)) !== 0 || (!isSaid && !this.types.tells(this.checker.getTypeAtLocation(value), to))) this.escape(value);
  }

  /** A value that goes where its calls are not seen */
  // @implements FINGERPRINT-8
  private escape(value: TS.Expression): void {
    if (this.types.moduleOf(this.checker.getSymbolAtLocation(value)) !== undefined) return;
    const blocks = this.types.escapesOf(this.checker.getTypeAtLocation(value));
    if (blocks.length > 0) this.widen('name', 'escapes', value, { blocks });
  }

  /** `import('./a').T` in a type */
  // @implements FINGERPRINT-7
  private importType(node: TS.ImportTypeNode): void {
    const { api } = this;
    if (node.qualifier !== undefined || !api.isLiteralTypeNode(node.argument) || !api.isStringLiteral(node.argument.literal)) return;
    const module = this.modules.resolve(this.path, node.argument.literal.text, node.argument.literal);
    if ('file' in module) this.found.uses.push(this.types.wholeModule(module.file));
  }

  /** A function that is put in a global, or in what an import gives, may be called from anywhere */
  // @implements FINGERPRINT-8
  private assignment(node: TS.BinaryExpression): void {
    const { api, checker } = this;
    // a member of a value that is not of the project is read where its calls are not seen
    const member = checker.getSymbolAtLocation(api.isPropertyAccessExpression(node.left) ? node.left.name : node.left)?.declarations ?? [];
    if (member.length > 0 && member.every((declaration) => this.modules.pathOf(declaration.getSourceFile()) === undefined)) this.escape(node.right);
    else this.given(node.right, checker.getTypeAtLocation(node.left));
    const bare = (each: TS.Expression): TS.Expression => (api.isParenthesizedExpression(each) || api.isAsExpression(each) || api.isTypeAssertionExpression(each) ? bare(each.expression) : each);
    const target = bare(node.left);
    const isImported = (each: TS.Expression): boolean => ((checker.getSymbolAtLocation(each)?.flags ?? 0) & api.SymbolFlags.Alias) !== 0;
    const isOutside = (each: TS.Expression): boolean => api.isIdentifier(each) && (checker.getSymbolAtLocation(each)?.declarations ?? []).every((declaration) => this.modules.pathOf(declaration.getSourceFile()) === undefined);
    let written = false;
    if (api.isIdentifier(target)) written = isOutside(target);
    else if (api.isPropertyAccessExpression(target) || api.isElementAccessExpression(target)) {
      const object = bare(target.expression);
      const owner = api.isPropertyAccessExpression(object) && object.name.text === 'prototype' ? bare(object.expression) : object;
      // a value that cannot be called changes no call
      written = (api.isIdentifier(owner) && GLOBAL_OBJECTS.has(owner.text) && isOutside(owner)) || ((isOutside(owner) || isImported(owner)) && this.types.callable(checker.getTypeAtLocation(node.right)));
    }
    if (written) this.widen('all', 'global', node, { all: true });
  }

  /** The values of the attributes, and the function that makes the elements, by the comment `@jsx` of the file or the settings */
  // @implements FINGERPRINT-7
  private jsx(node: TS.JsxOpeningLikeElement): void {
    this.handOver(node, node.attributes.properties.flatMap((property) => {
      const value = this.api.isJsxAttribute(property) ? property.initializer : property.expression;
      const given = value !== undefined && this.api.isJsxExpression(value) ? value.expression : value;
      return given === undefined ? [] : [given];
    }));
    const head = this.file.text.slice(0, this.file.statements[0]?.getStart(this.file) ?? 0);
    const factory = (/@jsx\s+([\w$]+)/.exec(head)?.[1] ?? this.program().jsxFactory ?? 'React').split('.')[0]!;
    const { Value, Alias } = this.api.SymbolFlags;
    this.use(this.types.blocksOf(this.checker.getSymbolsInScope(node, Value | Alias).find(({ name }) => name === factory)));
  }

  // @implements FINGERPRINT-7
  private program(): TS.CompilerOptions {
    return this.modules.optionsOf(this.path);
  }
}

// @implements FINGERPRINT-8
interface Packages {
  own: Set<string>;
  named: Set<string>;
  optional: Set<string>;
}

/** The program of the project, and which file a module is */
// @implements FINGERPRINT-7, FINGERPRINT-8
class Modules {
  // @implements FINGERPRINT-7
  readonly files: string[];
  // @implements FINGERPRINT-7
  readonly program: TS.Program;
  // @implements FINGERPRINT-8
  readonly withoutSettings: boolean;
  /** The files of the project by the absolute names that the program has for them: a script without an extension has that of JavaScript */
  // @implements FINGERPRINT-7
  private readonly byName: ReadonlyMap<string, string>;
  // @implements FINGERPRINT-7
  private readonly host: TS.CompilerHost;
  // @implements FINGERPRINT-7
  private readonly settings = new Map<string, TS.CompilerOptions | undefined>();
  // @implements FINGERPRINT-7
  private readonly caches = new Map<TS.CompilerOptions, TS.ModuleResolutionCache>();
  // @implements FINGERPRINT-7
  private readonly defaults: TS.CompilerOptions;
  // @implements FINGERPRINT-7
  private readonly found = new Map<string, Resolved>();
  // @implements FINGERPRINT-8
  private packages: Packages | undefined;

  // @implements FINGERPRINT-7, FINGERPRINT-8
  constructor(private readonly api: TypeScript, private readonly project: ProjectBlocks) {
    const { rootDir } = project;
    this.files = [...project.sources].filter(([, { language }]) => language === 'ts').map(([path]) => path);
    this.byName = new Map(this.files.map((path) => [this.nameOf(path), path]));
    this.defaults = { target: api.ScriptTarget.ESNext, module: api.ModuleKind.ESNext, moduleResolution: api.ModuleResolutionKind.Bundler };
    // a file takes the modules by the settings that are nearest to it, and the types of all are those of the settings that most files have
    const counts = new Map<TS.CompilerOptions, number>();
    for (const path of this.files) counts.set(this.optionsOf(path), (counts.get(this.optionsOf(path)) ?? 0) + 1);
    const options = [...counts].sort(([, a], [, b]) => b - a)[0]?.[0] ?? this.defaults;
    this.withoutSettings = this.files.length > 0 && [...this.settings.values()].every((each) => each === undefined);

    const host = (this.host = api.createCompilerHost(options));
    const { fileExists, getSourceFile, readFile } = host;
    const library = host.getDefaultLibLocation?.() ?? '';
    host.getCurrentDirectory = () => rootDir;
    const isTracked = (name: string): boolean => this.byName.has(name) || project.tracked.has(relative(rootDir, name).split(sep).join('/'));
    host.fileExists = (name) => {
      if (this.isOwn(name)) return isTracked(name);
      if (!fileExists.call(host, name)) return false;
      // a package of the project is in node_modules by a link: what a build made in it is there or not
      const real = name.startsWith(rootDir) ? realpathSync(name) : name;
      return !this.isOwn(real) || isTracked(real);
    };
    host.readFile = (name) => (this.byName.has(name) ? project.sources.get(this.byName.get(name)!)!.content : readFile.call(host, name));
    host.getSourceFile = (name, language, ...rest) => {
      const path = this.byName.get(name);
      if (path !== undefined) return this.parse(name, project.sources.get(path)!.content, language);
      if (!name.startsWith(`${library}/lib.`)) return getSourceFile.call(host, name, language, ...rest);
      const key = JSON.stringify([name, language]);
      if (!LIBRARY.has(key)) LIBRARY.set(key, getSourceFile.call(host, name, language, ...rest));
      return LIBRARY.get(key);
    };
    host.resolveModuleNameLiterals = (literals, containing, redirected, given, file) => literals.map((literal) => {
      const own = this.byName.get(containing);
      return this.lookUp(literal.text, containing, own === undefined ? given : this.optionsOf(own), api.getModeForUsageLocation(file, literal, given), redirected);
    });
    this.program = api.createProgram({ rootNames: [...this.byName.keys()], options, host });
  }

  /** Whether a file is of the project: one that git does not track is a build output or a note, and with it the same content would have other types */
  // @implements FINGERPRINT-7
  private isOwn(name: string): boolean {
    return name.startsWith(`${this.project.rootDir}/`) && !name.includes('/node_modules/');
  }

  // @implements FINGERPRINT-7
  private nameOf(path: string): string {
    return `${join(this.project.rootDir, path)}${extname(path) in SCRIPT_KINDS ? '' : '.js'}`;
  }

  // @implements FINGERPRINT-7
  sourceOf(path: string): TS.SourceFile | undefined {
    return this.program.getSourceFile(this.nameOf(path));
  }

  /** Whether the errors of the types of a file are told: of TypeScript, and of JavaScript that asks for it */
  // @implements FINGERPRINT-8
  isChecked(file: TS.SourceFile): boolean {
    const path = this.pathOf(file)!;
    return (SCRIPT_KINDS[extname(file.fileName)] ?? '').startsWith('TS') || this.optionsOf(path).checkJs === true || /^\s*\/\/\s*@ts-check(?![\w-])/m.test(file.text);
  }

  /** The script whose types a declaration file has: that of its name beside it */
  // @implements FINGERPRINT-7
  scriptOf(path: string): string | undefined {
    const [, base, kind] = /^(.*)\.d\.([cm]?)ts$/.exec(path) ?? [];
    return base === undefined ? undefined : [`${base}.${kind}js`, `${base}.jsx`].find((each) => this.project.sources.has(each));
  }

  // @implements FINGERPRINT-8
  isLibrary(file: TS.SourceFile): boolean {
    return this.program.isSourceFileDefaultLibrary(file);
  }

  /** The path of a file of the project; undefined for one of a package or of the language */
  // @implements FINGERPRINT-7
  pathOf(file: TS.SourceFile): string | undefined {
    return this.byName.get(file.fileName);
  }

  /** The file with one more declaration for each type with parameters: the type with `any` for each. No public function of the compiler makes such a type, and it does not have to be exported */
  // @implements FINGERPRINT-8
  private parse(name: string, content: string, language: TS.ScriptTarget | TS.CreateSourceFileOptions): TS.SourceFile {
    const { api } = this;
    const file = api.createSourceFile(name, content, language, false);
    if (!(SCRIPT_KINDS[extname(name)] ?? '').startsWith('TS')) return file;
    const added = file.statements.flatMap((statement) => {
      const { name: own, typeParameters } = statement as TS.ClassDeclaration;
      if (!(api.isClassDeclaration(statement) || api.isInterfaceDeclaration(statement) || api.isTypeAliasDeclaration(statement)) || own === undefined || typeParameters === undefined) return [];
      return `declare const ${ANY}${statement.getStart(file)}: ${own.text}<${typeParameters.map(() => 'any').join(', ')}>;`;
    });
    return added.length === 0 ? file : api.createSourceFile(name, `${content}\n${added.join('\n')}`, language, false);
  }

  /** The options of the `tsconfig.json` that is nearest to a file */
  // @implements FINGERPRINT-7, FINGERPRINT-8
  optionsOf(path: string): TS.CompilerOptions {
    for (let folder = posix.dirname(path); ; folder = posix.dirname(folder)) {
      const config = folder === '.' ? 'tsconfig.json' : `${folder}/tsconfig.json`;
      if (!this.settings.has(config)) this.settings.set(config, this.project.tracked.has(config) ? this.readSettings(config) : undefined);
      const options = this.settings.get(config);
      if (options !== undefined) return options;
      if (folder === '.') return (this.withDefaults ??= this.reading(this.defaults));
    }
  }
  // @implements FINGERPRINT-7
  private withDefaults: TS.CompilerOptions | undefined;

  // @implements FINGERPRINT-7
  private readonly reading = (options: TS.CompilerOptions): TS.CompilerOptions => ({ ...options, allowJs: true, noEmit: true, skipLibCheck: true, composite: false, incremental: false, moduleDetection: this.api.ModuleDetectionKind.Force });

  // @implements FINGERPRINT-8
  private readSettings(config: string): TS.CompilerOptions {
    const { api, project: { rootDir } } = this;
    const path = join(rootDir, config);
    const { config: json, error } = api.readConfigFile(path, api.sys.readFile);
    const { options, errors } = json === undefined ? { options: {}, errors: [] } : api.parseJsonConfigFileContent(json, { ...api.sys, readDirectory: () => [] }, dirname(path), undefined, path);
    // the settings that cannot be read are an error, and not those that are of another version of the compiler
    const failed = error ?? errors.find(({ code }) => UNREADABLE_SETTINGS.has(code));
    if (failed !== undefined) throw new PremiseError(`${config} cannot be read, so the types do not tell what the code calls: ${api.flattenDiagnosticMessageText(failed.messageText, ' ')}`);
    return this.reading(options);
  }

  // @implements FINGERPRINT-7
  private lookUp(name: string, containing: string, options: TS.CompilerOptions, mode?: TS.ResolutionMode, redirected?: TS.ResolvedProjectReference): TS.ResolvedModuleWithFailedLookupLocations {
    let cache = this.caches.get(options);
    if (cache === undefined) this.caches.set(options, (cache = this.api.createModuleResolutionCache(this.project.rootDir, (each) => each, options)));
    return this.api.resolveModuleName(name, containing, options, this.host, cache, redirected, mode);
  }

  /** What a module is that a file names; `literal` is the node that names it, when that is an import */
  // @implements FINGERPRINT-7, FINGERPRINT-8
  resolve(path: string, name: string, literal?: TS.StringLiteralLike): Resolved {
    const options = this.optionsOf(path);
    const mode = literal === undefined ? undefined : this.api.getModeForUsageLocation(this.sourceOf(path)!, literal, options);
    const key = JSON.stringify([name.startsWith('.') || name.startsWith('#') ? path : posix.dirname(path), name, mode]);
    let found = this.found.get(key);
    if (found === undefined) this.found.set(key, (found = this.find(path, name, options, mode)));
    return found;
  }

  // @implements FINGERPRINT-7, FINGERPRINT-8
  private find(path: string, name: string, options: TS.CompilerOptions, mode: TS.ResolutionMode): Resolved {
    if (isBuiltin(name)) return { is: 'package' };
    const { rootDir, tracked } = this.project;
    const resolved = this.lookUp(name, this.nameOf(path), options, mode).resolvedModule?.resolvedFileName;
    if (resolved !== undefined) {
      const own = this.byName.get(resolved) ?? relative(rootDir, resolved).split(sep).join('/');
      return tracked.has(own) ? { file: own } : { is: resolved.includes('/node_modules/') || !name.startsWith('.') ? 'package' : 'outside' };
    }
    if (name.startsWith('.') || name.startsWith('/')) {
      // a file that is no code (`./page.html?raw`), as the compiler knows none
      const target = posix.join(name.startsWith('/') ? '' : posix.dirname(path), name.replace(/[?#].*$/, ''));
      if (tracked.has(target)) return { file: target };
      return { is: !target.startsWith('..') && this.project.ignored([target]).has(target) ? 'build' : 'missing' };
    }
    const packageName = name.split('/').slice(0, name.startsWith('@') ? 2 : 1).join('/');
    const { own, named, optional } = this.packagesOf();
    // a package of the project is found by its entry, which is made by a build when it is not found
    if (own.has(packageName)) return { is: 'build' };
    for (let folder = dirname(join(rootDir, path)); ; folder = dirname(folder)) {
      if (existsSync(join(folder, 'node_modules', packageName))) return { is: 'package' };
      if (folder === dirname(folder)) break;
    }
    if (named.has(packageName)) return { is: 'absent', name: packageName };
    return { is: optional.has(packageName) ? 'package' : 'missing' };
  }

  /** The names of the packages of the project, of those that one of them or its lock file asks for, and of those that may be left out */
  // @implements FINGERPRINT-8
  private packagesOf(): Packages {
    if (this.packages !== undefined) return this.packages;
    const own = new Set<string>();
    const named = new Set<string>();
    const optional = new Set<string>();
    const read = (path: string): Record<string, unknown> => {
      try {
        return (JSON.parse(readFileSync(join(this.project.rootDir, path), 'utf-8')) ?? {}) as Record<string, unknown>;
      } catch {
        return {};
      }
    };
    for (const path of this.project.tracked) {
      if (posix.basename(path) === 'package.json') {
        const json = read(path);
        if (typeof json['name'] === 'string') own.add(json['name']);
        const meta = (json['peerDependenciesMeta'] ?? {}) as Record<string, { optional?: boolean }>;
        for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
          for (const name of Object.keys(json[field] ?? {})) (field === 'optionalDependencies' || (field === 'peerDependencies' && meta[name]?.optional === true) ? optional : named).add(name);
        }
      } else if (posix.basename(path) === 'package-lock.json') {
        for (const [place, each] of Object.entries((read(path)['packages'] ?? {}) as Record<string, { optional?: boolean }>)) {
          const at = place.lastIndexOf('node_modules/');
          if (at >= 0) (each.optional === true ? optional : named).add(place.slice(at + 'node_modules/'.length));
        }
      }
    }
    return (this.packages = { own, named, optional });
  }
}

/** The declarations of the language, which no project changes: a check that compares two states of a project reads them once */
// @implements FINGERPRINT-7
const LIBRARY = new Map<string, TS.SourceFile | undefined>();

/** The errors of the settings that leave them unread: a file that is not there or is no JSON, and one that goes on from itself */
// @implements FINGERPRINT-8
const UNREADABLE_SETTINGS = new Set([5012, 5014, 5083, 6053, 18000]);
