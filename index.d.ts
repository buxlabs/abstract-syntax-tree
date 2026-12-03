// Type definitions for abstract-syntax-tree
// Project: https://github.com/buxlabs/abstract-syntax-tree
// Definitions by: GitHub Copilot

/**
 * Base AST Node interface following ESTree specification
 */
interface Node {
  type: string
  [key: string]: any
}

/**
 * Program node (root of AST)
 */
interface Program extends Node {
  type: 'Program'
  body: Node[]
  sourceType?: 'script' | 'module'
}

/**
 * Parse options from meriyah
 */
interface ParseOptions {
  /**
   * The flag to enable module syntax support
   */
  module?: boolean
  /**
   * The flag to enable location information in the AST
   */
  loc?: boolean
  /**
   * The flag to enable ranges in the AST
   */
  ranges?: boolean
  /**
   * The flag to enable JSX syntax support
   */
  jsx?: boolean
  /**
   * The flag to enable comments in the AST
   */
  onComment?: ((type: string, value: string, start: number, end: number) => void) | any[]
  /**
   * The flag to enable tokens in the AST
   */
  onToken?: ((token: any) => void) | any[]
  /**
   * The flag to enable experimental features
   */
  next?: boolean
  /**
   * The flag to enable directives
   */
  directives?: boolean
  /**
   * The flag to enable global return
   */
  globalReturn?: boolean
  /**
   * The flag to enable implied strict mode
   */
  impliedStrict?: boolean
  /**
   * Enable web compatibility
   */
  webcompat?: boolean
  /**
   * Preserve parens
   */
  preserveParens?: boolean
  /**
   * Lexical binding
   */
  lexical?: boolean
  /**
   * The flag to disable web compatibility
   */
  raw?: boolean
}

/**
 * Generate options
 */
interface GenerateOptions {
  /**
   * String to use for indentation (defaults to "  ")
   */
  indent?: string
  /**
   * String to use for line endings (defaults to "\n")
   */
  lineEnd?: string
  /**
   * Indent level to start from (defaults to 0)
   */
  startingIndentLevel?: number
  /**
   * Generate comments if true (defaults to false)
   */
  comments?: boolean
  /**
   * Custom code generator
   */
  generator?: any
  /**
   * Source map generator
   */
  sourceMap?: any
}

/**
 * Remove options
 */
interface RemoveOptions {
  /**
   * If true, only the first match will be removed
   */
  first?: boolean
}

/**
 * Traverse options
 */
interface TraverseOptions {
  /**
   * Callback invoked when entering a node
   */
  enter?: (node: Node, parent?: Node) => void
  /**
   * Callback invoked when leaving a node
   */
  leave?: (node: Node, parent?: Node) => void
}

/**
 * Template options
 */
interface TemplateOptions {
  [key: string]: any
}

/**
 * Walk callback
 */
type WalkCallback = (node: Node, parent?: Node) => void

/**
 * Replace callback
 */
type ReplaceCallback = (node: Node, parent?: Node) => Node | Node[] | null | void

/**
 * Reduce callback
 */
type ReduceCallback<T> = (accumulator: T, node: Node) => T

/**
 * Remove callback
 */
type RemoveCallback = (node: Node, parent?: Node) => Node | null

/**
 * Node selector - can be a string selector, object to match, or wildcard
 */
type Selector = string | Partial<Node> | '*'

/**
 * The kind of a lexical binding
 */
type BindingKind =
  | 'var'
  | 'let'
  | 'const'
  | 'function'
  | 'class'
  | 'param'
  | 'catch'
  | 'import'
  | 'implicit'

/**
 * The kind of a scope
 */
type ScopeKind =
  | 'module'
  | 'global'
  | 'function'
  | 'block'
  | 'for'
  | 'switch'
  | 'catch'
  | 'class'

/**
 * A reference to a binding (or an unresolved/global reference)
 */
interface Reference {
  /**
   * The identifier node the reference originates from
   */
  identifier: Node
  /**
   * The name of the referenced identifier
   */
  readonly name: string
  /**
   * The scope the reference occurs in
   */
  scope: Scope
  /**
   * The AST node that directly contains the reference's identifier
   */
  parent: Node
  /**
   * The resolved binding, or null when the reference is unresolved (a global)
   */
  binding: Binding | null
  /**
   * Whether the reference reads the value
   */
  read: boolean
  /**
   * Whether the reference writes the value
   */
  write: boolean
  /**
   * Whether the reference was resolved to a binding
   */
  readonly resolved: boolean
}

/**
 * A lexical binding (declaration) within a scope
 */
interface Binding {
  /**
   * The declared name
   */
  name: string
  /**
   * The kind of the binding
   */
  kind: BindingKind
  /**
   * The scope the binding belongs to
   */
  scope: Scope
  /**
   * The first identifier node that declares the binding
   */
  identifier: Node | null
  /**
   * All identifier nodes that declare the binding (multiple for var/function)
   */
  declarations: Node[]
  /**
   * The declaration node the binding originates from
   */
  node: Node
  /**
   * All references that resolve to this binding
   */
  references: Reference[]
  /**
   * Whether the binding is referenced at least once
   */
  readonly referenced: boolean
  /**
   * Whether the binding is never reassigned
   */
  readonly constant: boolean
  /**
   * The references that read the binding
   */
  readonly reads: Reference[]
  /**
   * The references that write the binding
   */
  readonly writes: Reference[]
}

/**
 * An unresolved reference collected on the root scope
 */
interface Global {
  name: string
  references: Reference[]
}

/**
 * A lexical scope in the scope tree
 */
interface Scope {
  /**
   * The kind of the scope
   */
  type: ScopeKind
  /**
   * The node that creates the scope
   */
  node: Node
  /**
   * The enclosing scope, or null for the root
   */
  parent: Scope | null
  /**
   * The nested scopes
   */
  children: Scope[]
  /**
   * The bindings declared in this scope
   */
  bindings: Binding[]
  /**
   * The references that occur directly in this scope
   */
  references: Reference[]
  /**
   * Unresolved references, only populated on the root scope
   */
  globals: Global[]
  /**
   * The root scope of the tree
   */
  readonly root: Scope
  /**
   * The nearest function or module scope
   */
  readonly variableScope: Scope
  /**
   * Returns a binding declared in this scope by name
   */
  getBinding(name: string): Binding | undefined
  /**
   * Resolves a binding by name, walking up the scope chain
   */
  lookup(name: string): Binding | null
  /**
   * Returns the reference for a given identifier node, or null when the node is
   * not a reference (e.g. a declaration or a property key)
   */
  getReference(node: Node): Reference | null
}

type ModuleMap =
  | Record<string, string | Node>
  | Map<string, string | Node>
  | ((id: string) => string | Node | undefined)

/**
 * Resolves a specifier to a module id. Return null to leave it as an import,
 * or undefined when nothing was found, which is reported as missing.
 */
type ResolveCallback = (specifier: string, importer: string) => string | null | undefined

type ExternalOption = string[] | RegExp | ((specifier: string, importer: string) => boolean)

interface Dependency {
  /**
   * The specifier exactly as written in the source
   */
  specifier: string
  /**
   * The resolved module id, or null when the dependency is external or missing
   */
  id: string | null
  /**
   * Whether the dependency is left as an import rather than resolved
   */
  external: boolean
  /**
   * Set when the specifier could not be resolved and missing is "collect"
   */
  missing?: boolean
  /**
   * The import or export node that names the source
   */
  node: Node
}

interface GraphModule {
  /**
   * The module id
   */
  id: string
  /**
   * The parsed module
   */
  tree: Node
  /**
   * The dependencies, in the order their nodes appear
   */
  dependencies: Dependency[]
  /**
   * The import declarations of the module
   */
  imports: Node[]
  /**
   * The export declarations of the module
   */
  exports: Node[]
  /**
   * Whether the module was written as CommonJS and converted to modules syntax
   */
  commonjs: boolean
  /**
   * The dependencies that are left as imports
   */
  readonly external: Dependency[]
}

interface GraphOptions {
  /**
   * The id of the entry module, "entry" by default
   */
  entry?: string
  /**
   * The modules available to resolve against; nothing is read from disk
   */
  modules?: ModuleMap
  /**
   * Overrides resolution entirely; returning null marks a specifier external
   */
  resolve?: ResolveCallback
  /**
   * Specifiers to leave as imports instead of resolving
   */
  external?: ExternalOption
  /**
   * What to do with an unresolvable relative specifier: "throw" (default) or
   * "collect", which gathers it into the missing list instead
   */
  missing?: "throw" | "collect"
  /**
   * Whether to convert CommonJS modules to modules syntax, true by default.
   * A module that already uses import or export is never touched. Anything
   * that cannot be converted without running it is refused rather than
   * translated, so this only ever turns off the conversion, never a check.
   */
  commonjs?: boolean
}

interface BundleOptions extends GraphOptions {
  /**
   * Whether to remove unused declarations from the result, true by default
   */
  treeshake?: boolean
  /**
   * How to materialize a namespace import: "auto" (default) dissolves it into
   * the bindings it reads when every use is a static property access, "object"
   * always builds the namespace object
   */
  namespace?: "auto" | "object"
  /**
   * What to do with a circular import: "allow" (default) or "throw"
   */
  cycles?: "allow" | "throw"
}

interface Metrics {
  /**
   * Complexity, counted two ways. Both are summed over the whole tree
   */
  complexity: {
    /**
     * How hard the code is to follow: breaks in the linear flow, each costing
     * more the deeper it nests. else, a switch and a run of the same logical
     * operator cost one each. Recursion is not counted
     */
    cognitive: number
    /**
     * How many paths run through the code: one, plus one for every branch and
     * short circuit
     */
    cyclomatic: number
  }
  /**
   * The deepest nesting of control flow. An else if does not nest, and
   * functions do not reset the count. Zero without control flow
   */
  depth: number
  /**
   * Lack of cohesion of methods (LCOM4) of the worst class: the number of
   * groups its methods fall into when joined by shared fields or calls. One is
   * cohesive; zero means there was no class
   */
  cohesion: number
}

interface Graph {
  /**
   * The id of the entry module
   */
  entry: string
  /**
   * Every reachable module, by id
   */
  modules: Map<string, GraphModule>
  /**
   * Module ids in evaluation order, dependencies before their importers
   */
  order: string[]
  /**
   * Circular import paths, each ending where it started. Reported rather than
   * thrown on, because circular imports are valid modules
   */
  cycles: string[][]
  /**
   * Specifiers left as imports, each listed once
   */
  externals: string[]
  /**
   * Unresolvable specifiers, only populated when missing is "collect"
   */
  missing: Array<{ specifier: string; importer: string }>
}

interface RenameOptions {
  /**
   * Which bindings to rename:
   * - "all" (default) renames every binding with the name, in every scope
   * - "top" renames only the binding declared in the root scope
   * - a Scope renames only the binding declared in that scope, which must come
   *   from a scope() call on the same tree
   */
  scope?: "all" | "top" | Scope
}

/**
 * Abstract Syntax Tree class
 */
declare class AbstractSyntaxTree {
  /**
   * Parses source code into an AST
   */
  static parse(source: string, options?: ParseOptions): Program

  /**
   * Generates source code from an AST
   */
  static generate(tree: Node, options?: GenerateOptions): string

  /**
   * Finds nodes matching the selector
   */
  static find(tree: Node, selector: Selector): Node[]

  /**
   * Executes callback for each matching node
   */
  static each(tree: Node, selector: Selector, callback: WalkCallback): void

  /**
   * Finds the first node matching the selector
   */
  static first(tree: Node, selector: Selector): Node | undefined

  /**
   * Finds the last node matching the selector
   */
  static last(tree: Node, selector: Selector): Node | undefined

  /**
   * Counts nodes matching the selector
   */
  static count(tree: Node, selector: Selector): number

  /**
   * Checks if tree has nodes matching the selector
   */
  static has(tree: Node, selector: Selector): boolean

  /**
   * Removes nodes matching the target
   */
  static remove(tree: Node, target: Selector | RemoveCallback, options?: RemoveOptions): void

  /**
   * Prepends a node to the tree body
   */
  static prepend(tree: Node, node: Node | string): void

  /**
   * Appends a node to the tree body
   */
  static append(tree: Node, node: Node | string): void

  /**
   * Checks if two nodes are equal
   */
  static equal(node1: Node, node2: Node): boolean

  /**
   * Checks if node matches the selector
   */
  static match(node: Node, selector: Selector): boolean

  /**
   * Walks through all nodes in the tree
   */
  static walk(tree: Node, callback: WalkCallback): void

  /**
   * Traverses the tree with enter/leave callbacks
   */
  static traverse(tree: Node, options: TraverseOptions): void

  /**
   * Replaces nodes in the tree
   */
  static replace(tree: Node, options: ReplaceCallback | TraverseOptions): void

  /**
   * Reduces the tree to a single value
   */
  static reduce<T>(tree: Node, callback: ReduceCallback<T>, accumulator: T): T

  /**
   * Builds a lexical scope tree from the AST
   */
  static scope(tree: Node): Scope

  /**
   * Renames bindings with the given name and all of their references. Renames
   * every scope by default; pass options.scope to target one binding.
   *
   * Throws when the new name is already declared in the same scope, or when the
   * rename would change what an identifier resolves to.
   */
  static rename(tree: Node, from: string, to: string, options?: RenameOptions): Node

  /**
   * Walks the module graph from the entry and returns the modules it reaches,
   * their evaluation order, any circular imports and any external specifiers.
   * Nothing is read from disk; modules come from options.modules.
   */
  static graph(tree: Node | string, options?: GraphOptions): Graph

  /**
   * Removes unused, side effect free declarations from the tree
   */
  static prune(tree: Node): Node

  /**
   * Measures complexity, nesting depth and class cohesion
   */
  static metrics(tree: Node | string): Metrics

  /**
   * Bundles the entry module and everything it imports into a single program.
   * Module bodies are concatenated into one scope, bindings are renamed only
   * where names collide, and unused declarations are removed unless treeshake
   * is false. Nothing is read from disk; modules come from options.modules.
   *
   * The module trees are mutated and spliced into the result.
   */
  static bundle(tree: Node | string, options?: BundleOptions): Program

  /**
   * Serializes a node into a JavaScript value
   */
  static serialize(node: Node): any

  /**
   * Creates template nodes with placeholders
   */
  static template(source: string, options?: TemplateOptions): Node | Node[]

  /**
   * Creates a program node
   */
  static program(body: Node[], options?: ParseOptions): Program

  /**
   * Creates an IIFE (Immediately Invoked Function Expression)
   */
  static iife(body: Node[]): Node

  // Node constructors
  static Node: typeof NodeClass
  static SourceLocation: typeof SourceLocationClass
  static Position: typeof PositionClass
  static Identifier: typeof IdentifierClass
  static Literal: typeof LiteralClass
  static RegExpLiteral: typeof RegExpLiteralClass
  static Program: typeof ProgramClass
  static Function: typeof FunctionClass
  static Statement: typeof StatementClass
  static ExpressionStatement: typeof ExpressionStatementClass
  static Directive: typeof DirectiveClass
  static BlockStatement: typeof BlockStatementClass
  static FunctionBody: typeof FunctionBodyClass
  static EmptyStatement: typeof EmptyStatementClass
  static DebuggerStatement: typeof DebuggerStatementClass
  static WithStatement: typeof WithStatementClass
  static ReturnStatement: typeof ReturnStatementClass
  static LabeledStatement: typeof LabeledStatementClass
  static BreakStatement: typeof BreakStatementClass
  static ContinueStatement: typeof ContinueStatementClass
  static IfStatement: typeof IfStatementClass
  static SwitchStatement: typeof SwitchStatementClass
  static SwitchCase: typeof SwitchCaseClass
  static ThrowStatement: typeof ThrowStatementClass
  static TryStatement: typeof TryStatementClass
  static CatchClause: typeof CatchClauseClass
  static WhileStatement: typeof WhileStatementClass
  static DoWhileStatement: typeof DoWhileStatementClass
  static ForStatement: typeof ForStatementClass
  static ForInStatement: typeof ForInStatementClass
  static Declaration: typeof DeclarationClass
  static FunctionDeclaration: typeof FunctionDeclarationClass
  static VariableDeclaration: typeof VariableDeclarationClass
  static VariableDeclarator: typeof VariableDeclaratorClass
  static Expression: typeof ExpressionClass
  static ThisExpression: typeof ThisExpressionClass
  static ArrayExpression: typeof ArrayExpressionClass
  static ObjectExpression: typeof ObjectExpressionClass
  static Property: typeof PropertyClass
  static FunctionExpression: typeof FunctionExpressionClass
  static UnaryExpression: typeof UnaryExpressionClass
  static UnaryOperator: typeof UnaryOperatorClass
  static UpdateExpression: typeof UpdateExpressionClass
  static UpdateOperator: typeof UpdateOperatorClass
  static BinaryExpression: typeof BinaryExpressionClass
  static BinaryOperator: typeof BinaryOperatorClass
  static AssignmentExpression: typeof AssignmentExpressionClass
  static AssignmentOperator: typeof AssignmentOperatorClass
  static LogicalExpression: typeof LogicalExpressionClass
  static LogicalOperator: typeof LogicalOperatorClass
  static MemberExpression: typeof MemberExpressionClass
  static ConditionalExpression: typeof ConditionalExpressionClass
  static CallExpression: typeof CallExpressionClass
  static NewExpression: typeof NewExpressionClass
  static SequenceExpression: typeof SequenceExpressionClass
  static Pattern: typeof PatternClass
  static ForOfStatement: typeof ForOfStatementClass
  static Super: typeof SuperClass
  static SpreadElement: typeof SpreadElementClass
  static YieldExpression: typeof YieldExpressionClass
  static TemplateLiteral: typeof TemplateLiteralClass
  static TaggedTemplateExpression: typeof TaggedTemplateExpressionClass
  static TemplateElement: typeof TemplateElementClass
  static ObjectPattern: typeof ObjectPatternClass
  static ArrayPattern: typeof ArrayPatternClass
  static RestElement: typeof RestElementClass
  static AssignmentPattern: typeof AssignmentPatternClass
  static Class: typeof ClassClass
  static ClassBody: typeof ClassBodyClass
  static MethodDefinition: typeof MethodDefinitionClass
  static ClassDeclaration: typeof ClassDeclarationClass
  static ClassExpression: typeof ClassExpressionClass
  static MetaProperty: typeof MetaPropertyClass
  static ModuleDeclaration: typeof ModuleDeclarationClass
  static ModuleSpecifier: typeof ModuleSpecifierClass
  static ImportDeclaration: typeof ImportDeclarationClass
  static ImportSpecifier: typeof ImportSpecifierClass
  static ImportDefaultSpecifier: typeof ImportDefaultSpecifierClass
  static ImportNamespaceSpecifier: typeof ImportNamespaceSpecifierClass
  static ExportNamedDeclaration: typeof ExportNamedDeclarationClass
  static ExportSpecifier: typeof ExportSpecifierClass
  static ExportDefaultDeclaration: typeof ExportDefaultDeclarationClass
  static ExportAllDeclaration: typeof ExportAllDeclarationClass
  static AwaitExpression: typeof AwaitExpressionClass
  static BigIntLiteral: typeof BigIntLiteralClass
  static ChainExpression: typeof ChainExpressionClass
  static ChainElement: typeof ChainElementClass
  static ImportExpression: typeof ImportExpressionClass

  // Transform functions
  static toBinaryExpression: (node: Node) => Node

  // Optimization functions
  static binaryExpressionReduction: (tree: Node) => void
  static ifStatementRemoval: (tree: Node) => void
  static logicalExpressionReduction: (tree: Node) => void
  static memberExpressionReduction: (tree: Node) => void
  static negationOperatorRemoval: (tree: Node) => void
  static ternaryOperatorReduction: (tree: Node) => void
  static typeofOperatorReduction: (tree: Node) => void

  /**
   * The internal AST tree
   */
  private _tree: Program

  /**
   * Creates a new AbstractSyntaxTree instance
   * @param source Source code string or AST object
   * @param options Parse options
   */
  constructor(source?: string | Node, options?: ParseOptions)

  /**
   * Gets the type of the tree
   */
  get type(): string

  /**
   * Gets the body of the tree
   */
  get body(): Node[]

  /**
   * Sets the body of the tree
   */
  set body(body: Node[])

  /**
   * Gets the generated source code
   */
  get source(): string

  /**
   * Gets the source map
   */
  get map(): any

  /**
   * Finds nodes matching the selector
   */
  find(selector: Selector): Node[]

  /**
   * Executes callback for each matching node
   */
  each(selector: Selector, callback: WalkCallback): void

  /**
   * Finds the first node matching the selector
   */
  first(selector: Selector): Node | undefined

  /**
   * Finds the last node matching the selector
   */
  last(selector: Selector): Node | undefined

  /**
   * Counts nodes matching the selector
   */
  count(selector: Selector): number

  /**
   * Checks if tree has nodes matching the selector
   */
  has(selector: Selector): boolean

  /**
   * Removes nodes matching the target
   */
  remove(target: Selector | RemoveCallback, options?: RemoveOptions): void

  /**
   * Walks through all nodes in the tree
   */
  walk(callback: WalkCallback): void

  /**
   * Traverses the tree with enter/leave callbacks
   */
  traverse(options: TraverseOptions): void

  /**
   * Replaces nodes in the tree
   */
  replace(options: ReplaceCallback | TraverseOptions): void

  /**
   * Reduces the tree to a single value
   */
  reduce<T>(callback: ReduceCallback<T>, accumulator: T): T

  /**
   * Builds a lexical scope tree from the AST
   */
  scope(): Scope

  /**
   * Renames bindings with the given name and all of their references. Renames
   * every scope by default; pass options.scope to target one binding.
   *
   * Throws when the new name is already declared in the same scope, or when the
   * rename would change what an identifier resolves to.
   */
  rename(from: string, to: string, options?: RenameOptions): Node

  /**
   * Walks the module graph from the entry and returns the modules it reaches,
   * their evaluation order, any circular imports and any external specifiers.
   * Nothing is read from disk; modules come from options.modules.
   */
  graph(options?: GraphOptions): Graph

  /**
   * Removes unused, side effect free declarations from the tree
   */
  prune(): Node

  /**
   * Measures complexity, nesting depth and class cohesion
   */
  metrics(): Metrics

  /**
   * Bundles the entry module and everything it imports into a single program.
   * Module bodies are concatenated into one scope, bindings are renamed only
   * where names collide, and unused declarations are removed unless treeshake
   * is false. Nothing is read from disk; modules come from options.modules.
   *
   * The module trees are mutated and spliced into the result.
   */
  bundle(options?: BundleOptions): Program

  /**
   * Prepends a node to the tree body
   */
  prepend(node: Node | string): void

  /**
   * Appends a node to the tree body
   */
  append(node: Node | string): void

  /**
   * Wraps the tree body with a callback
   */
  wrap(callback: (body: Node[]) => Node[]): void

  /**
   * Unwraps the tree body
   */
  unwrap(): void

  /**
   * Marks the tree
   */
  mark(): void
}

// Node class constructors
declare class NodeClass {
  type: string
  loc: any
  constructor(options?: any)
}

declare class SourceLocationClass {
  constructor(options?: any)
}

declare class PositionClass {
  constructor(options?: any)
}

declare class IdentifierClass {
  type: 'Identifier'
  name: string
  constructor(param: string | { name: string; [key: string]: any })
}

declare class LiteralClass {
  type: 'Literal'
  value: any
  raw?: string
  constructor(options?: any)
}

declare class RegExpLiteralClass {
  type: 'RegExpLiteral'
  pattern: string
  flags: string
  constructor(options?: any)
}

declare class ProgramClass {
  type: 'Program'
  body: Node[]
  constructor(options?: any)
}

declare class FunctionClass {
  constructor(options?: any)
}

declare class StatementClass {
  constructor(options?: any)
}

declare class ExpressionStatementClass {
  type: 'ExpressionStatement'
  expression: Node
  constructor(options?: any)
}

declare class DirectiveClass {
  constructor(options?: any)
}

declare class BlockStatementClass {
  type: 'BlockStatement'
  body: Node[]
  constructor(options?: any)
}

declare class FunctionBodyClass {
  constructor(options?: any)
}

declare class EmptyStatementClass {
  type: 'EmptyStatement'
  constructor(options?: any)
}

declare class DebuggerStatementClass {
  type: 'DebuggerStatement'
  constructor(options?: any)
}

declare class WithStatementClass {
  type: 'WithStatement'
  object: Node
  body: Node
  constructor(options?: any)
}

declare class ReturnStatementClass {
  type: 'ReturnStatement'
  argument: Node | null
  constructor(options?: any)
}

declare class LabeledStatementClass {
  type: 'LabeledStatement'
  label: Node
  body: Node
  constructor(options?: any)
}

declare class BreakStatementClass {
  type: 'BreakStatement'
  label: Node | null
  constructor(options?: any)
}

declare class ContinueStatementClass {
  type: 'ContinueStatement'
  label: Node | null
  constructor(options?: any)
}

declare class IfStatementClass {
  type: 'IfStatement'
  test: Node
  consequent: Node
  alternate: Node | null
  constructor(options?: any)
}

declare class SwitchStatementClass {
  type: 'SwitchStatement'
  discriminant: Node
  cases: Node[]
  constructor(options?: any)
}

declare class SwitchCaseClass {
  type: 'SwitchCase'
  test: Node | null
  consequent: Node[]
  constructor(options?: any)
}

declare class ThrowStatementClass {
  type: 'ThrowStatement'
  argument: Node
  constructor(options?: any)
}

declare class TryStatementClass {
  type: 'TryStatement'
  block: Node
  handler: Node | null
  finalizer: Node | null
  constructor(options?: any)
}

declare class CatchClauseClass {
  type: 'CatchClause'
  param: Node | null
  body: Node
  constructor(options?: any)
}

declare class WhileStatementClass {
  type: 'WhileStatement'
  test: Node
  body: Node
  constructor(options?: any)
}

declare class DoWhileStatementClass {
  type: 'DoWhileStatement'
  body: Node
  test: Node
  constructor(options?: any)
}

declare class ForStatementClass {
  type: 'ForStatement'
  init: Node | null
  test: Node | null
  update: Node | null
  body: Node
  constructor(options?: any)
}

declare class ForInStatementClass {
  type: 'ForInStatement'
  left: Node
  right: Node
  body: Node
  constructor(options?: any)
}

declare class DeclarationClass {
  constructor(options?: any)
}

declare class FunctionDeclarationClass {
  type: 'FunctionDeclaration'
  id: Node | null
  params: Node[]
  body: Node
  constructor(options?: any)
}

declare class VariableDeclarationClass {
  type: 'VariableDeclaration'
  declarations: Node[]
  kind: 'var' | 'let' | 'const'
  constructor(options?: any)
}

declare class VariableDeclaratorClass {
  type: 'VariableDeclarator'
  id: Node
  init: Node | null
  constructor(options?: any)
}

declare class ExpressionClass {
  constructor(options?: any)
}

declare class ThisExpressionClass {
  type: 'ThisExpression'
  constructor(options?: any)
}

declare class ArrayExpressionClass {
  type: 'ArrayExpression'
  elements: (Node | null)[]
  constructor(options?: any)
}

declare class ObjectExpressionClass {
  type: 'ObjectExpression'
  properties: Node[]
  constructor(options?: any)
}

declare class PropertyClass {
  type: 'Property'
  key: Node
  value: Node
  kind: 'init' | 'get' | 'set'
  constructor(options?: any)
}

declare class FunctionExpressionClass {
  type: 'FunctionExpression'
  id: Node | null
  params: Node[]
  body: Node
  constructor(options?: any)
}

declare class UnaryExpressionClass {
  type: 'UnaryExpression'
  operator: string
  argument: Node
  prefix: boolean
  constructor(options?: any)
}

declare class UnaryOperatorClass {
  constructor(options?: any)
}

declare class UpdateExpressionClass {
  type: 'UpdateExpression'
  operator: string
  argument: Node
  prefix: boolean
  constructor(options?: any)
}

declare class UpdateOperatorClass {
  constructor(options?: any)
}

declare class BinaryExpressionClass {
  type: 'BinaryExpression'
  operator: string
  left: Node
  right: Node
  constructor(options?: any)
}

declare class BinaryOperatorClass {
  constructor(options?: any)
}

declare class AssignmentExpressionClass {
  type: 'AssignmentExpression'
  operator: string
  left: Node
  right: Node
  constructor(options?: any)
}

declare class AssignmentOperatorClass {
  constructor(options?: any)
}

declare class LogicalExpressionClass {
  type: 'LogicalExpression'
  operator: string
  left: Node
  right: Node
  constructor(options?: any)
}

declare class LogicalOperatorClass {
  constructor(options?: any)
}

declare class MemberExpressionClass {
  type: 'MemberExpression'
  object: Node
  property: Node
  computed: boolean
  constructor(options?: any)
}

declare class ConditionalExpressionClass {
  type: 'ConditionalExpression'
  test: Node
  consequent: Node
  alternate: Node
  constructor(options?: any)
}

declare class CallExpressionClass {
  type: 'CallExpression'
  callee: Node
  arguments: Node[]
  constructor(options?: any)
}

declare class NewExpressionClass {
  type: 'NewExpression'
  callee: Node
  arguments: Node[]
  constructor(options?: any)
}

declare class SequenceExpressionClass {
  type: 'SequenceExpression'
  expressions: Node[]
  constructor(options?: any)
}

declare class PatternClass {
  constructor(options?: any)
}

declare class ForOfStatementClass {
  type: 'ForOfStatement'
  left: Node
  right: Node
  body: Node
  await: boolean
  constructor(options?: any)
}

declare class SuperClass {
  type: 'Super'
  constructor(options?: any)
}

declare class SpreadElementClass {
  type: 'SpreadElement'
  argument: Node
  constructor(options?: any)
}

declare class YieldExpressionClass {
  type: 'YieldExpression'
  argument: Node | null
  delegate: boolean
  constructor(options?: any)
}

declare class TemplateLiteralClass {
  type: 'TemplateLiteral'
  quasis: Node[]
  expressions: Node[]
  constructor(options?: any)
}

declare class TaggedTemplateExpressionClass {
  type: 'TaggedTemplateExpression'
  tag: Node
  quasi: Node
  constructor(options?: any)
}

declare class TemplateElementClass {
  type: 'TemplateElement'
  value: { raw: string; cooked?: string }
  tail: boolean
  constructor(options?: any)
}

declare class ObjectPatternClass {
  type: 'ObjectPattern'
  properties: Node[]
  constructor(options?: any)
}

declare class ArrayPatternClass {
  type: 'ArrayPattern'
  elements: (Node | null)[]
  constructor(options?: any)
}

declare class RestElementClass {
  type: 'RestElement'
  argument: Node
  constructor(options?: any)
}

declare class AssignmentPatternClass {
  type: 'AssignmentPattern'
  left: Node
  right: Node
  constructor(options?: any)
}

declare class ClassClass {
  constructor(options?: any)
}

declare class ClassBodyClass {
  type: 'ClassBody'
  body: Node[]
  constructor(options?: any)
}

declare class MethodDefinitionClass {
  type: 'MethodDefinition'
  key: Node
  value: Node
  kind: 'constructor' | 'method' | 'get' | 'set'
  computed: boolean
  static: boolean
  constructor(options?: any)
}

declare class ClassDeclarationClass {
  type: 'ClassDeclaration'
  id: Node | null
  superClass: Node | null
  body: Node
  constructor(options?: any)
}

declare class ClassExpressionClass {
  type: 'ClassExpression'
  id: Node | null
  superClass: Node | null
  body: Node
  constructor(options?: any)
}

declare class MetaPropertyClass {
  type: 'MetaProperty'
  meta: Node
  property: Node
  constructor(options?: any)
}

declare class ModuleDeclarationClass {
  constructor(options?: any)
}

declare class ModuleSpecifierClass {
  constructor(options?: any)
}

declare class ImportDeclarationClass {
  type: 'ImportDeclaration'
  specifiers: Node[]
  source: Node
  constructor(options?: any)
}

declare class ImportSpecifierClass {
  type: 'ImportSpecifier'
  imported: Node
  local: Node
  constructor(options?: any)
}

declare class ImportDefaultSpecifierClass {
  type: 'ImportDefaultSpecifier'
  local: Node
  constructor(options?: any)
}

declare class ImportNamespaceSpecifierClass {
  type: 'ImportNamespaceSpecifier'
  local: Node
  constructor(options?: any)
}

declare class ExportNamedDeclarationClass {
  type: 'ExportNamedDeclaration'
  declaration: Node | null
  specifiers: Node[]
  source: Node | null
  constructor(options?: any)
}

declare class ExportSpecifierClass {
  type: 'ExportSpecifier'
  exported: Node
  local: Node
  constructor(options?: any)
}

declare class ExportDefaultDeclarationClass {
  type: 'ExportDefaultDeclaration'
  declaration: Node
  constructor(options?: any)
}

declare class ExportAllDeclarationClass {
  type: 'ExportAllDeclaration'
  source: Node
  exported: Node | null
  constructor(options?: any)
}

declare class AwaitExpressionClass {
  type: 'AwaitExpression'
  argument: Node
  constructor(options?: any)
}

declare class BigIntLiteralClass {
  type: 'BigIntLiteral'
  value: string | bigint
  constructor(options?: any)
}

declare class ChainExpressionClass {
  type: 'ChainExpression'
  expression: Node
  constructor(options?: any)
}

declare class ChainElementClass {
  constructor(options?: any)
}

declare class ImportExpressionClass {
  type: 'ImportExpression'
  source: Node
  constructor(options?: any)
}

export = AbstractSyntaxTree
