const { writeSection } = require('./sections')

const child = (key, options) => ({ key, ...options })
const separated = (list, options) => ({ list, separated: true, trailing: true, ...options })
const items = (list, depth = 1) => ({ list, depth })
const apart = (list, separator = ' ') => ({ list, apart: separator })
const has = ({ spacing }, name) => `before${name}` in spacing
const semicolon = (node) => has(node, 'Semicolon') && ';'
const terminator = (node) => (has(node, 'Comma') ? ',' : has(node, 'Semicolon') && ';')
const optional = (node, key) => node[key] && child(key)

function key (node) {
  return [node.computed && '[', child('key'), node.computed && ']']
}

function positionOf (keys, word) {
  return keys.indexOf(`before${word[0].toUpperCase()}${word.slice(1)}`)
}

function modifiers (node) {
  const words = [
    node.accessibility,
    node.declare && 'declare',
    node.static && 'static',
    node.type.startsWith('TSAbstract') && 'abstract',
    node.override && 'override',
    node.readonly === true && 'readonly'
  ].filter(Boolean)
  if (words.length < 2) return words
  const keys = Object.keys(node.spacing)
  if (words.filter((word) => positionOf(keys, word) === -1).length > 1) return words
  return words.sort((left, right) => positionOf(keys, left) - positionOf(keys, right))
}

function signature (node) {
  return [optional(node, 'typeParameters'), '(', separated('params'), ')', optional(node, 'returnType')]
}

function writeArrowReturn (state, node) {
  if (node.spacing === undefined) {
    state.write(' => ')
    state.generator[node.typeAnnotation.type](node.typeAnnotation, state)
    return
  }
  state.write('=>')
  writeSection(state, node.spacing.beforeTypeAnnotation)
  state.generator[node.typeAnnotation.type](node.typeAnnotation, state)
}

function arrowSignature (node) {
  return [...signature({ ...node, returnType: null }), child('returnType', { write: writeArrowReturn })]
}

function sign (value, word) {
  if (value === '+' || value === '-') return [value, word]
  return [value && word]
}

function heritage (node) {
  return [child('expression'), optional(node, 'typeArguments')]
}

function assertion (keyword) {
  return () => [child('expression'), keyword, child('typeAnnotation')]
}

const layouts = {
  TSTypeAnnotation: (node) => [has(node, 'TypeAnnotation') && ':', child('typeAnnotation')],
  TSLiteralType: () => [child('literal')],
  TSParenthesizedType: () => ['(', child('typeAnnotation'), ')'],
  TSTypeReference: (node) => [child('typeName'), optional(node, 'typeArguments')],
  TSQualifiedName: () => [child('left'), '.', child('right')],
  TSUnionType: (node) => [has(node, 'Operator') && '|', separated('types', { trailing: false, separator: '|' })],
  TSIntersectionType: (node) => [has(node, 'Operator') && '&', separated('types', { trailing: false, separator: '&' })],
  TSArrayType: () => [child('elementType'), '[', ']'],
  TSIndexedAccessType: () => [child('objectType'), '[', child('indexType'), ']'],
  TSTypeOperator: (node) => [node.operator, child('typeAnnotation')],
  TSInferType: () => ['infer', child('typeParameter')],
  TSConditionalType: () => [child('checkType'), 'extends', child('extendsType'), '?', child('trueType'), ':', child('falseType')],
  TSFunctionType: arrowSignature,
  TSConstructorType: (node) => [node.abstract && 'abstract', 'new', ...arrowSignature(node)],
  TSTypePredicate: (node) => [
    node.asserts && 'asserts',
    child('parameterName'),
    node.typeAnnotation && 'is',
    optional(node, 'typeAnnotation')
  ],
  TSTypeQuery: (node) => ['typeof', child('exprName'), optional(node, 'typeArguments')],
  TSImportType: (node) => [
    'import',
    '(',
    child('source'),
    node.options && ',',
    node.options && child('options'),
    ')',
    node.qualifier && '.',
    optional(node, 'qualifier'),
    optional(node, 'typeArguments')
  ],
  TSTupleType: () => ['[', separated('elementTypes'), ']'],
  TSNamedTupleMember: (node) => [child('label'), node.optional && '?', ':', child('elementType')],
  TSOptionalType: () => [child('typeAnnotation'), '?'],
  TSRestType: () => ['...', child('typeAnnotation')],
  TSMappedType: (node) => [
    '{',
    ...sign(node.readonly, 'readonly'),
    '[',
    child('key'),
    'in',
    child('constraint'),
    node.nameType && 'as',
    optional(node, 'nameType'),
    ']',
    ...sign(node.optional, '?'),
    node.typeAnnotation && ':',
    optional(node, 'typeAnnotation'),
    terminator(node),
    '}'
  ],
  TSTypeLiteral: () => ['{', items('members'), '}'],
  TSPropertySignature: (node) => [
    node.readonly && 'readonly',
    ...key(node),
    node.optional && '?',
    optional(node, 'typeAnnotation'),
    terminator(node)
  ],
  TSMethodSignature: (node) => [
    node.kind !== 'method' && node.kind,
    ...key(node),
    node.optional && '?',
    ...signature(node),
    terminator(node)
  ],
  TSCallSignatureDeclaration: (node) => [...signature(node), terminator(node)],
  TSConstructSignatureDeclaration: (node) => ['new', ...signature(node), terminator(node)],
  TSIndexSignature: (node) => [
    ...modifiers(node),
    '[',
    separated('parameters'),
    ']',
    optional(node, 'typeAnnotation'),
    terminator(node)
  ],
  TSTypeParameterDeclaration: () => ['<', separated('params'), '>'],
  TSTypeParameterInstantiation: () => ['<', separated('params'), '>'],
  TSTypeParameter: (node) => [
    node.const && 'const',
    node.in && 'in',
    node.out && 'out',
    child('name'),
    node.constraint && 'extends',
    optional(node, 'constraint'),
    node.default && '=',
    optional(node, 'default')
  ],
  TSTypeAliasDeclaration: (node) => [
    node.declare && 'declare',
    'type',
    child('id'),
    optional(node, 'typeParameters'),
    '=',
    child('typeAnnotation'),
    semicolon(node)
  ],
  TSInterfaceDeclaration: (node) => [
    node.declare && 'declare',
    'interface',
    child('id'),
    optional(node, 'typeParameters'),
    node.extends?.length > 0 && 'extends',
    separated('extends', { trailing: false }),
    child('body')
  ],
  TSInterfaceBody: () => ['{', items('body'), '}'],
  TSInterfaceHeritage: heritage,
  TSClassImplements: heritage,
  TSEnumDeclaration: (node) => [node.declare && 'declare', node.const && 'const', 'enum', child('id'), child('body')],
  TSEnumBody: () => ['{', separated('members'), '}'],
  TSEnumMember: (node) => [child('id'), node.initializer && '=', optional(node, 'initializer')],
  TSModuleDeclaration: (node) => [
    node.declare && 'declare',
    node.kind !== 'global' && node.kind,
    child('id'),
    node.body ? child('body') : semicolon(node)
  ],
  TSModuleBlock: () => ['{', items('body'), '}'],
  TSDeclareFunction: (node) => [
    node.declare && 'declare',
    node.async && 'async',
    'function',
    node.generator && '*',
    optional(node, 'id'),
    ...signature(node),
    semicolon(node)
  ],
  TSEmptyBodyFunctionExpression: signature,
  TSImportEqualsDeclaration: (node) => [
    'import',
    node.importKind === 'type' && 'type',
    child('id'),
    '=',
    child('moduleReference'),
    semicolon(node)
  ],
  TSExternalModuleReference: () => ['require', '(', child('expression'), ')'],
  TSExportAssignment: (node) => ['export', '=', child('expression'), semicolon(node)],
  TSNamespaceExportDeclaration: (node) => ['export', 'as', 'namespace', child('id'), semicolon(node)],
  TSParameterProperty: (node) => [apart('decorators'), ...modifiers(node), child('parameter')],
  TSAsExpression: assertion('as'),
  TSSatisfiesExpression: assertion('satisfies'),
  TSTypeAssertion: () => ['<', child('typeAnnotation'), '>', child('expression')],
  TSNonNullExpression: () => [child('expression'), '!'],
  TSInstantiationExpression: () => [child('expression'), child('typeArguments')]
}

module.exports = { layouts, modifiers, signature, optional, terminator }
