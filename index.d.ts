interface Node {
  type: string
  [key: string]: any
}

interface Program extends Node {
  type: 'Program'
  body: Node[]
  sourceType?: 'script' | 'module'
}

interface ParseOptions {
  loc?: boolean
  ranges?: boolean
  jsx?: boolean
  onComment?: ((type: string, value: string, start: number, end: number) => void) | any[]
  onToken?: ((token: any) => void) | any[]
  next?: boolean
  directives?: boolean
  preserveParens?: boolean
  lexical?: boolean
  raw?: boolean
  whitespace?: boolean
  typescript?: boolean
  source?: string
  validateRegex?: boolean
  onInsertedSemicolon?: ((position: number) => void)
}

interface GenerateOptions {
  indent?: string
  lineEnd?: string
  startingIndentLevel?: number
  comments?: boolean
  quotes?: 'single' | 'double' | 'auto'
  generator?: any
  expressionsPrecedence?: Record<string, number>
  output?: any
  sourceMap?: any
}

interface RemoveOptions {
  first?: boolean
}

interface TraverseOptions {
  enter?: (node: Node, parent?: Node) => void
  leave?: (node: Node, parent?: Node) => void
}

interface TemplateOptions {
  [key: string]: any
}

type WalkCallback = (node: Node, parent?: Node) => void

type ReplaceCallback = (node: Node, parent?: Node) => Node | Node[] | null | void

type ReduceCallback<T> = (accumulator: T, node: Node) => T

type RemoveCallback = (node: Node, parent?: Node) => Node | null

type Selector = string | Partial<Node> | '*'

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
  | 'enum'
  | 'namespace'
  | 'type'
  | 'interface'
  | 'type-parameter'

type ScopeKind =
  | 'module'
  | 'global'
  | 'function'
  | 'block'
  | 'for'
  | 'switch'
  | 'catch'
  | 'class'
  | 'type'
  | 'enum'
  | 'namespace'

interface Reference {
  identifier: Node
  readonly name: string
  scope: Scope
  parent: Node
  binding: Binding | null
  read: boolean
  write: boolean
  space: 'value' | 'type' | 'namespace' | 'any'
  readonly resolved: boolean
}

interface Binding {
  name: string
  kind: BindingKind
  scope: Scope
  identifier: Node | null
  declarations: Node[]
  node: Node
  references: Reference[]
  readonly referenced: boolean
  readonly constant: boolean
  readonly reads: Reference[]
  readonly writes: Reference[]
}

interface Global {
  name: string
  references: Reference[]
}

interface Scope {
  type: ScopeKind
  node: Node
  parent: Scope | null
  children: Scope[]
  bindings: Binding[]
  typeBindings: Binding[]
  references: Reference[]
  globals: Global[]
  typeGlobals: Global[]
  readonly root: Scope
  readonly variableScope: Scope
  getBinding(name: string): Binding | undefined
  lookup(name: string): Binding | null
  getTypeBinding(name: string): Binding | undefined
  lookupType(name: string): Binding | null
  getReference(node: Node): Reference | null
}

type ModuleMap =
  | Record<string, string | Node>
  | Map<string, string | Node>
  | ((id: string) => string | Node | undefined)

type ResolveCallback = (specifier: string, importer: string) => string | null | undefined

type ExternalOption = string[] | RegExp | ((specifier: string, importer: string) => boolean)

interface Dependency {
  specifier: string
  id: string | null
  external: boolean
  missing?: boolean
  node: Node
}

interface GraphModule {
  id: string
  tree: Node
  dependencies: Dependency[]
  imports: Node[]
  exports: Node[]
  commonjs: boolean
  readonly external: Dependency[]
}

interface GraphOptions {
  entry?: string
  modules?: ModuleMap
  resolve?: ResolveCallback
  external?: ExternalOption
  missing?: "throw" | "collect"
  commonjs?: boolean
  typescript?: boolean
}

interface BundleOptions extends GraphOptions {
  treeshake?: boolean
  namespace?: "auto" | "object"
  cycles?: "allow" | "throw"
}

interface MetricsOptions {
  functions?: boolean
  typescript?: boolean
}

interface FunctionMetrics {
  name: string | null
  line: number | null
  complexity: {
    cognitive: number
    cyclomatic: number
  }
  depth: number
}

interface Metrics {
  complexity: {
    cognitive: number
    cyclomatic: number
  }
  depth: number
  cohesion: number
  functions?: FunctionMetrics[]
}

interface Graph {
  entry: string
  modules: Map<string, GraphModule>
  order: string[]
  cycles: string[][]
  externals: string[]
  missing: Array<{ specifier: string; importer: string }>
}

interface RenameOptions {
  scope?: "all" | "top" | Scope
}

declare class AbstractSyntaxTree {
  static parse(source: string, options?: ParseOptions): Program

  static generate(tree: Node, options?: GenerateOptions): string

  static find(tree: Node, selector: Selector): Node[]

  static each(tree: Node, selector: Selector, callback: WalkCallback): void

  static first(tree: Node, selector: Selector): Node | undefined

  static last(tree: Node, selector: Selector): Node | undefined

  static count(tree: Node, selector: Selector): number

  static has(tree: Node, selector: Selector): boolean

  static remove(tree: Node, target: Selector | RemoveCallback, options?: RemoveOptions): void

  static prepend(tree: Node, node: Node | string): void

  static append(tree: Node, node: Node | string): void

  static equal(node1: Node, node2: Node): boolean

  static match(node: Node, selector: Selector): boolean

  static walk(tree: Node, callback: WalkCallback): void

  static traverse(tree: Node, options: TraverseOptions): void

  static replace(tree: Node, options: ReplaceCallback | TraverseOptions): void

  static reduce<T>(tree: Node, callback: ReduceCallback<T>, accumulator: T): T

  static scope(tree: Node): Scope

  static rename(tree: Node, from: string, to: string, options?: RenameOptions): Node

  static graph(tree: Node | string, options?: GraphOptions): Graph

  static prune(tree: Node): Node

  static metrics(tree: Node | string, options?: MetricsOptions): Metrics

  static bundle(tree: Node | string, options?: BundleOptions): Program

  static serialize(node: Node): any

  static template(source: string, options?: TemplateOptions, parseOptions?: ParseOptions): Node | Node[]

  static program(body: Node[], options?: ParseOptions): Program

  static iife(body: Node[]): Node

  static Node: typeof NodeClass
  static SourceLocation: typeof SourceLocationClass
  static Position: typeof PositionClass
  static Identifier: typeof IdentifierClass
  static Whitespace: typeof WhitespaceClass
  static Comment: typeof CommentClass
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

  static toBinaryExpression: (node: Node) => Node

  static binaryExpressionReduction: (tree: Node) => void
  static ifStatementRemoval: (tree: Node) => void
  static logicalExpressionReduction: (tree: Node) => void
  static memberExpressionReduction: (tree: Node) => void
  static negationOperatorRemoval: (tree: Node) => void
  static ternaryOperatorReduction: (tree: Node) => void
  static typeofOperatorReduction: (tree: Node) => void

  private _tree: Program

  constructor(source?: string | Node, options?: ParseOptions)

  get type(): string

  get body(): Node[]

  set body(body: Node[])

  get source(): string

  get map(): any

  find(selector: Selector): Node[]

  each(selector: Selector, callback: WalkCallback): void

  first(selector: Selector): Node | undefined

  last(selector: Selector): Node | undefined

  count(selector: Selector): number

  has(selector: Selector): boolean

  remove(target: Selector | RemoveCallback, options?: RemoveOptions): void

  walk(callback: WalkCallback): void

  traverse(options: TraverseOptions): void

  replace(options: ReplaceCallback | TraverseOptions): void

  reduce<T>(callback: ReduceCallback<T>, accumulator: T): T

  scope(): Scope

  rename(from: string, to: string, options?: RenameOptions): Node

  graph(options?: GraphOptions): Graph

  prune(): Node

  metrics(options?: MetricsOptions): Metrics

  bundle(options?: BundleOptions): Program

  prepend(node: Node | string): void

  append(node: Node | string): void

  wrap(callback: (body: Node[]) => Node[]): void

  unwrap(): void

  mark(): void
}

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

declare class WhitespaceClass {
  type: 'Whitespace'
  value: string
  constructor(param: string | { value: string; [key: string]: any })
}

declare class CommentClass {
  type: 'Comment'
  kind: 'block' | 'line' | 'hashbang'
  value: string
  constructor(param: string | { kind: 'block' | 'line' | 'hashbang'; value: string; [key: string]: any })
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
