const { writeAttributeValue } = require('../jsx')
const { writeSequence, writeNode } = require('../write')
const { nameOfToken } = require('../../spacing/names')
const { writeSection } = require('./sections')
const { writeParts, writeSemicolons, endsWithoutSemicolon } = require('./write')
const typescript = require('./typescript')

const child = (key, options) => ({ key, ...options })
const separated = (list, options) => ({ list, separated: true, trailing: true, ...options })
const statements = (list, depth = 1) => ({ list, depth })
const apart = (list, separator = ' ') => ({ list, apart: separator })
const semicolon = ({ spacing }) => 'beforeSemicolon' in spacing && ';'
const has = ({ spacing }, name) => `before${name}` in spacing

function nameOf (node) {
  return node.name ?? node.value
}

function writeName (state, node) {
  state.generator[node.type]({ ...node, loc: undefined }, state)
}

function writeMethod (state, value) {
  if (value.spacing === undefined) {
    writeSequence(state, value.params)
    state.write(' ')
    writeNode(state, value.body)
    return
  }
  writeParts(value, state, [...typescript.signature(value), value.body && child('body')])
}

function key (node) {
  return [node.computed && '[', child('key'), node.computed && ']']
}

function modifiers (node, isFunction) {
  const kind = node.kind === 'get' || node.kind === 'set' ? node.kind : false
  return [
    apart('decorators'),
    ...typescript.modifiers(node),
    isFunction && node.value.async && 'async',
    isFunction && node.value.generator && '*',
    isFunction && kind
  ]
}

function attributes (node) {
  if (!has(node, 'With') && !(node.attributes?.length > 0)) return []
  return ['with', '{', separated('attributes'), '}']
}

function renaming (node, first, second) {
  const isRenamed = has(node, 'As') || nameOf(node[first]) !== nameOf(node[second])
  return [child(first), isRenamed && 'as', isRenamed && child(second)]
}

function parenthesized (keyword, test) {
  return (node) => [keyword, '(', child(test), ')', child('body')]
}

function jump (keyword, argument) {
  return (node) => [keyword, node[argument] && child(argument), semicolon(node)]
}

function operation (node) {
  return [child('left'), node.operator ?? '=', child('right')]
}

function functionLayout (node) {
  return [
    node.declare && 'declare',
    node.async && 'async',
    'function',
    node.generator && '*',
    node.id && child('id', { write: writeName }),
    ...typescript.signature(node),
    child('body')
  ]
}

function classLayout (node) {
  return [
    apart('decorators'),
    has(node, 'Export') && 'export',
    has(node, 'Default') && 'default',
    node.declare && 'declare',
    node.abstract && 'abstract',
    'class',
    node.id && child('id', { write: writeName }),
    node.typeParameters && child('typeParameters'),
    node.superClass && 'extends',
    node.superClass && child('superClass'),
    node.superTypeArguments && child('superTypeArguments'),
    node.implements?.length > 0 && 'implements',
    separated('implements', { trailing: false }),
    child('body')
  ]
}

function importSpecifiers (node) {
  const { specifiers } = node
  const firstNamed = specifiers.findIndex((specifier) => specifier.type === 'ImportSpecifier')
  const hasBraces = has(node, 'SpecifiersClose') || firstNamed >= 0
  const split = firstNamed >= 0 ? firstNamed : specifiers.length
  return [
    separated('specifiers', { to: split, trailing: hasBraces, continues: hasBraces }),
    hasBraces && '{',
    hasBraces && separated('specifiers', { from: split }),
    hasBraces && '}',
    (hasBraces || specifiers.length > 0) && 'from'
  ]
}

function writeTemplate (node, state) {
  const { quasis, spacing } = node
  const key = node.type === 'TemplateLiteral' ? 'expressions' : 'types'
  state.write('`')
  node[key].forEach((expression, index) => {
    const entry = spacing[key]?.[index]
    state.generator.TemplateElement(quasis[index], state)
    state.write('${')
    writeSection(state, entry?.before)
    writeNode(state, expression)
    writeSection(state, entry?.after)
    state.write('}')
  })
  state.generator.TemplateElement(quasis[quasis.length - 1], state)
  state.write('`')
}

function writeProgram (node, state) {
  writeParts(node, state, [statements('body', 0)])
  writeSection(state, node.spacing.end, true)
}

function holdsExport ({ declaration }) {
  return declaration.spacing !== undefined && has(declaration, 'Export')
}

function writeIdentifierName (state, node) {
  if (node.decorators) writeSection(state, node.spacing[`before${nameOfToken('Identifier', node.name, new Set())}`] ?? [{ type: 'Whitespace', value: ' ' }])
  state.write(node.name, node)
}

function methodLayout (node) {
  return [
    ...modifiers(node, true),
    ...key(node),
    node.optional && '?',
    child('value', { write: writeMethod }),
    node.value.body === null && semicolon(node)
  ]
}

function fieldLayout (isAccessor) {
  return (node) => [
    ...modifiers(node, false),
    isAccessor && 'accessor',
    ...key(node),
    node.optional && '?',
    node.definite && '!',
    node.typeAnnotation && child('typeAnnotation'),
    node.value && '=',
    node.value && child('value'),
    semicolon(node)
  ]
}

const layouts = {
  ...typescript.layouts,
  ExpressionStatement: (node) => [child('expression'), semicolon(node)],
  BlockStatement: () => ['{', statements('body'), '}'],
  DebuggerStatement: (node) => ['debugger', semicolon(node)],
  ReturnStatement: jump('return', 'argument'),
  ThrowStatement: jump('throw', 'argument'),
  BreakStatement: jump('break', 'label'),
  ContinueStatement: jump('continue', 'label'),
  LabeledStatement: () => [child('label'), ':', child('body')],
  IfStatement: (node) => [
    'if',
    '(',
    child('test'),
    ')',
    child('consequent'),
    node.alternate && !has(node, 'Else') && endsWithoutSemicolon(node.consequent) && { bare: (state) => state.write(';') },
    node.alternate && 'else',
    node.alternate && child('alternate')
  ],
  WhileStatement: parenthesized('while', 'test'),
  DoWhileStatement: (node) => ['do', child('body'), 'while', '(', child('test'), ')', semicolon(node)],
  SwitchStatement: () => ['switch', '(', child('discriminant'), ')', '{', statements('cases'), '}'],
  SwitchCase: (node) => [node.test ? 'case' : 'default', node.test && child('test'), ':', statements('consequent')],
  ForStatement: (node) => [
    'for',
    '(',
    node.init && child('init'),
    ';',
    node.test && child('test'),
    ';',
    node.update && child('update'),
    ')',
    child('body')
  ],
  ForInStatement: () => ['for', '(', child('left'), 'in', child('right'), ')', child('body')],
  ForOfStatement: (node) => ['for', node.await && 'await', '(', child('left'), 'of', child('right'), ')', child('body')],
  TryStatement: (node) => [
    'try',
    child('block'),
    node.handler && child('handler'),
    node.finalizer && 'finally',
    node.finalizer && child('finalizer')
  ],
  CatchClause: (node) => ['catch', node.param && '(', node.param && child('param'), node.param && ')', child('body')],
  Identifier: (node) => [
    apart('decorators'),
    { bare: (state) => writeIdentifierName(state, node) },
    node.optional && '?',
    has(node, 'Definite') && '!',
    node.typeAnnotation && child('typeAnnotation')
  ],
  VariableDeclaration: (node) => [
    node.declare && 'declare',
    ...node.kind.split(' '),
    separated('declarations', { trailing: false }),
    semicolon(node)
  ],
  VariableDeclarator: (node) => [child('id'), node.definite && !node.id.typeAnnotation && '!', node.init && '=', node.init && child('init')],
  FunctionDeclaration: functionLayout,
  FunctionExpression: functionLayout,
  ArrowFunctionExpression: (node) => {
    const { params } = node
    const hasParentheses = has(node, 'Close') || params.length !== 1 || params[0].type !== 'Identifier' || params[0].typeAnnotation || node.typeParameters || node.returnType
    return [
      node.async && 'async',
      node.typeParameters && child('typeParameters'),
      hasParentheses && '(',
      separated('params'),
      hasParentheses && ')',
      node.returnType && child('returnType'),
      '=>',
      child('body')
    ]
  },
  ClassDeclaration: classLayout,
  ClassExpression: classLayout,
  ClassBody: (node) => [
    '{',
    statements('body'),
    { bare: (state) => writeSemicolons(state, node.spacing.beforeSemicolons) },
    '}'
  ],
  StaticBlock: () => ['static', '{', statements('body'), '}'],
  Decorator: () => ['@', child('expression')],
  MethodDefinition: methodLayout,
  TSAbstractMethodDefinition: methodLayout,
  PropertyDefinition: fieldLayout(false),
  TSAbstractPropertyDefinition: fieldLayout(false),
  AccessorProperty: fieldLayout(true),
  TSAbstractAccessorProperty: fieldLayout(true),
  Property: (node) => {
    if (node.shorthand) return [child('value')]
    if (node.method || node.kind !== 'init') {
      return [...modifiers(node, true), ...key(node), child('value', { write: writeMethod })]
    }
    return [...key(node), ':', child('value', { fallback: ' ' })]
  },
  ImportDeclaration: (node) => [
    'import',
    node.phase,
    node.importKind === 'type' && 'type',
    ...importSpecifiers(node),
    child('source'),
    ...attributes(node),
    semicolon(node)
  ],
  ImportSpecifier: (node) => [node.importKind === 'type' && 'type', ...renaming(node, 'imported', 'local')],
  ImportNamespaceSpecifier: () => ['*', 'as', child('local')],
  ImportAttribute: () => [child('key'), ':', child('value')],
  ImportExpression: (node) => [
    'import',
    node.phase && '.',
    node.phase,
    '(',
    child('source'),
    node.options && ',',
    node.options && child('options'),
    has(node, 'TrailingComma') && ',',
    ')'
  ],
  ExportNamedDeclaration: (node) => {
    if (node.declaration) return [!holdsExport(node) && 'export', child('declaration')]
    return [
      'export',
      node.exportKind === 'type' && 'type',
      '{',
      separated('specifiers'),
      '}',
      node.source && 'from',
      node.source && child('source'),
      ...attributes(node),
      semicolon(node)
    ]
  },
  ExportSpecifier: (node) => [node.exportKind === 'type' && 'type', ...renaming(node, 'local', 'exported')],
  ExportDefaultDeclaration: (node) => (holdsExport(node) ? [child('declaration')] : ['export', 'default', child('declaration'), semicolon(node)]),
  ExportAllDeclaration: (node) => [
    'export',
    node.exportKind === 'type' && 'type',
    '*',
    node.exported && 'as',
    node.exported && child('exported'),
    'from',
    child('source'),
    ...attributes(node),
    semicolon(node)
  ],
  MetaProperty: () => [child('meta'), '.', child('property')],
  ArrayExpression: () => ['[', separated('elements'), ']'],
  ArrayPattern: (node) => [apart('decorators'), '[', separated('elements'), ']', node.optional && '?', typescript.optional(node, 'typeAnnotation')],
  ObjectExpression: () => ['{', separated('properties'), '}'],
  ObjectPattern: (node) => [apart('decorators'), '{', separated('properties'), '}', node.optional && '?', typescript.optional(node, 'typeAnnotation')],
  SequenceExpression: () => [separated('expressions', { trailing: false })],
  UnaryExpression: (node) => [node.operator, child('argument')],
  UpdateExpression: (node) => (node.prefix ? [node.operator, child('argument')] : [child('argument'), node.operator]),
  BinaryExpression: operation,
  LogicalExpression: operation,
  AssignmentExpression: operation,
  AssignmentPattern: operation,
  ConditionalExpression: () => [child('test'), '?', child('consequent'), ':', child('alternate')],
  CallExpression: (node) => [child('callee'), node.optional && '?.', typescript.optional(node, 'typeArguments'), '(', separated('arguments'), ')'],
  NewExpression: (node) => {
    const hasParentheses = has(node, 'Close') || node.arguments.length > 0
    return ['new', child('callee'), typescript.optional(node, 'typeArguments'), hasParentheses && '(', hasParentheses && separated('arguments'), hasParentheses && ')']
  },
  MemberExpression: (node) => {
    if (node.computed) return [child('object'), node.optional && '?.', '[', child('property'), ']']
    return [child('object'), node.optional ? '?.' : '.', child('property')]
  },
  YieldExpression: (node) => ['yield', node.delegate && '*', node.argument && child('argument')],
  AwaitExpression: () => ['await', child('argument')],
  SpreadElement: () => ['...', child('argument')],
  RestElement: (node) => [apart('decorators'), '...', child('argument'), typescript.optional(node, 'typeAnnotation')],
  TaggedTemplateExpression: (node) => [child('tag'), typescript.optional(node, 'typeArguments'), child('quasi')],
  ParenthesizedExpression: () => ['(', child('expression'), ')'],
  JSXOpeningElement: (node) => ['<', child('name'), typescript.optional(node, 'typeArguments'), apart('attributes', ''), node.selfClosing && '/', '>'],
  JSXClosingElement: () => ['<', '/', child('name'), '>'],
  JSXOpeningFragment: () => ['<', '>'],
  JSXClosingFragment: () => ['<', '/', '>'],
  JSXAttribute: (node) => [child('name'), node.value && '=', node.value && child('value', { write: writeAttributeValue })],
  JSXSpreadAttribute: () => ['{', '...', child('argument'), '}'],
  JSXExpressionContainer: () => ['{', child('expression'), '}'],
  JSXSpreadChild: () => ['{', '...', child('expression'), '}'],
  JSXMemberExpression: () => [child('object'), '.', child('property')],
  JSXNamespacedName: () => [child('namespace'), ':', child('name')]
}

const writers = {
  Program: writeProgram,
  TemplateLiteral: writeTemplate,
  TSTemplateLiteralType: writeTemplate,
  ImportDefaultSpecifier: (node, state) => writeNode(state, node.local)
}

for (const [type, layout] of Object.entries(layouts)) {
  writers[type] = (node, state) => writeParts(node, state, layout(node))
}

module.exports = writers
