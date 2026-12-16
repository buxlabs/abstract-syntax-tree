const { quoteString } = require('./quote')
const { NEEDS_PARENTHESES, isLooser, needsParentheses } = require('./precedence')
const {
  writeNode,
  writeList,
  writeSequence,
  writeWrapped,
  writeOperand,
  writeKey,
  assignsToObjectPattern
} = require('./write')
const { writeComments } = require('./comments')

function writeTypeParametersOfArrow (state, node) {
  if (node.params.length !== 1 || node.params[0].constraint || node.spacing !== undefined) return writeNode(state, node)
  state.write('<')
  writeNode(state, node.params[0])
  state.write(',>')
}

function ArrowFunctionExpression (node, state) {
  state.write(node.async ? 'async ' : '', node)
  const { params, body } = node
  if (node.typeParameters) writeTypeParametersOfArrow(state, node.typeParameters)
  if (params?.length === 1 && params[0].type === 'Identifier' && !params[0].typeAnnotation && !params[0].optional && !node.typeParameters && !node.returnType) {
    state.write(params[0].name, params[0])
  } else if (params != null) {
    writeSequence(state, params)
  }
  if (node.returnType) {
    const type = node.returnType.typeAnnotation
    state.write(': ')
    writeWrapped(state, type, type.type === 'TSFunctionType' || type.type === 'TSConstructorType')
  }
  state.write(' => ')
  writeWrapped(state, body, body.type === 'ObjectExpression' || assignsToObjectPattern(body))
}

function ThisExpression (node, state) {
  state.write('this', node)
}

function Super (node, state) {
  state.write('super', node)
}

function RestElement (node, state) {
  for (const decorator of node.decorators ?? []) {
    writeNode(state, decorator)
    state.write(' ')
  }
  state.write('...')
  writeNode(state, node.argument)
  if (node.typeAnnotation) writeNode(state, node.typeAnnotation)
}

function YieldExpression (node, state) {
  state.write(node.delegate ? 'yield*' : 'yield')
  if (!node.argument) return
  state.write(' ')
  writeNode(state, node.argument)
}

function AwaitExpression (node, state) {
  state.write('await ', node)
  writeOperand(state, node.argument, node)
}

function TemplateElement (node, state) {
  const { raw } = node.value
  const isAsWritten = node.raw != null && node.raw.replace(/\r\n?/g, '\n') === raw
  state.write(isAsWritten ? node.raw : raw, node)
}

function TemplateLiteral (node, state) {
  const { quasis, expressions } = node
  state.write('`')
  expressions.forEach((expression, index) => {
    state.generator.TemplateElement(quasis[index], state)
    state.write('${')
    writeNode(state, expression)
    state.write('}')
  })
  state.generator.TemplateElement(quasis[quasis.length - 1], state)
  state.write('`')
}

function TaggedTemplateExpression (node, state) {
  writeOperand(state, node.tag, node)
  if (node.typeArguments) writeNode(state, node.typeArguments)
  writeNode(state, node.quasi)
}

function writeElement (state, element) {
  if (element != null) writeNode(state, element)
}

function ArrayExpression (node, state) {
  if (node.decorators) writePatternDecorators(node, state)
  const { elements } = node
  state.write('[')
  writeList(state, elements, writeElement)
  if (elements.length > 0 && elements[elements.length - 1] == null) state.write(', ')
  state.write(']')
  writePatternSuffix(node, state)
}

function writeProperties (state, properties, indent) {
  properties.forEach((property, index) => {
    if (index > 0) state.write(`,${state.lineEnd}`)
    writeComments(state, property.comments, indent)
    state.write(indent)
    writeNode(state, property)
  })
}

function hasComments (state, node) {
  return state.writeComments && (node.comments != null || node.trailingComments != null)
}

function ObjectExpression (node, state) {
  const indent = state.indent.repeat(state.indentLevel++)
  const inner = indent + state.indent
  state.write('{')
  if (node.properties.length > 0) {
    state.write(state.lineEnd)
    writeComments(state, node.comments, inner)
    writeProperties(state, node.properties, inner)
    state.write(state.lineEnd)
    writeComments(state, node.trailingComments, inner)
    state.write(indent)
  } else if (hasComments(state, node)) {
    state.write(state.lineEnd)
    writeComments(state, node.comments, inner)
    writeComments(state, node.trailingComments, inner)
    state.write(indent)
  }
  state.write('}')
  state.indentLevel--
}

function writePatternDecorators (node, state) {
  for (const decorator of node.decorators ?? []) {
    writeNode(state, decorator)
    state.write(' ')
  }
}

function writePatternSuffix (node, state) {
  if (node.optional) state.write('?')
  if (node.typeAnnotation) writeNode(state, node.typeAnnotation)
}

function ObjectPattern (node, state) {
  writePatternDecorators(node, state)
  state.write('{')
  writeList(state, node.properties)
  state.write('}')
  writePatternSuffix(node, state)
}

function SequenceExpression (node, state) {
  writeSequence(state, node.expressions)
}

function writesOwnParentheses (node) {
  if (node.type === 'SequenceExpression') return true
  return node.type === 'BinaryExpression' && node.operator === 'in'
}

function ParenthesizedExpression (node, state) {
  writeWrapped(state, node.expression, !writesOwnParentheses(node.expression))
}

function isSameSign (operator, argument) {
  if (operator !== '+' && operator !== '-') return false
  if (argument.type !== 'UnaryExpression' && argument.type !== 'UpdateExpression') return false
  return argument.prefix && argument.operator.startsWith(operator)
}

function UnaryExpression (node, state) {
  const { operator, argument } = node
  if (!node.prefix) {
    writeNode(state, argument)
    state.write(operator)
    return
  }
  state.write(operator)
  const isWrapped = needsParentheses(state, argument, node)
  if (operator.length > 1 || (!isWrapped && isSameSign(operator, argument))) state.write(' ')
  writeWrapped(state, argument, isWrapped)
}

function UpdateExpression (node, state) {
  if (node.prefix) state.write(node.operator)
  writeNode(state, node.argument)
  if (!node.prefix) state.write(node.operator)
}

function writeAssignment (state, node, operator) {
  writeWrapped(state, node.left, node.left.type === 'TSAsExpression' || node.left.type === 'TSSatisfiesExpression' || node.left.type === 'TSTypeAssertion')
  state.write(` ${operator} `)
  writeNode(state, node.right)
}

function AssignmentExpression (node, state) {
  writeAssignment(state, node, node.operator)
}

function AssignmentPattern (node, state) {
  writeAssignment(state, node, '=')
}

function BinaryExpression (node, state) {
  const isIn = node.operator === 'in'
  if (isIn) state.write('(')
  writeOperand(state, node.left, node, false)
  state.write(` ${node.operator} `)
  writeOperand(state, node.right, node, true)
  if (isIn) state.write(')')
}

function isLooseTest (state, test) {
  const precedence = state.expressionsPrecedence[test.type]
  return precedence === NEEDS_PARENTHESES || precedence <= state.expressionsPrecedence.ConditionalExpression
}

function ConditionalExpression (node, state) {
  writeWrapped(state, node.test, isLooseTest(state, node.test))
  state.write(' ? ')
  writeNode(state, node.consequent)
  state.write(' : ')
  writeNode(state, node.alternate)
}

function needsParenthesesAsTarget (state, node, type) {
  return node.type === 'ChainExpression' || isLooser(state, node, type)
}

function containsCall (node) {
  let current = node
  while (current.type === 'MemberExpression') current = current.object
  return current.type === 'CallExpression'
}

function NewExpression (node, state) {
  const { callee } = node
  state.write('new ')
  writeWrapped(state, callee, needsParenthesesAsTarget(state, callee, 'CallExpression') || containsCall(callee))
  if (node.typeArguments) writeNode(state, node.typeArguments)
  writeSequence(state, node.arguments)
}

function CallExpression (node, state) {
  writeWrapped(state, node.callee, needsParenthesesAsTarget(state, node.callee, 'CallExpression'))
  if (node.optional) state.write('?.')
  if (node.typeArguments) writeNode(state, node.typeArguments)
  writeSequence(state, node.arguments)
}

function ChainExpression (node, state) {
  writeNode(state, node.expression)
}

function MemberExpression (node, state) {
  writeWrapped(state, node.object, needsParenthesesAsTarget(state, node.object, 'MemberExpression'))
  if (node.computed) {
    if (node.optional) state.write('?.')
    writeKey(state, { computed: true, key: node.property })
  } else {
    state.write(node.optional ? '?.' : '.')
    writeNode(state, node.property)
  }
}

function MetaProperty (node, state) {
  state.write(`${node.meta.name}.${node.property.name}`, node)
}

function unescape (raw) {
  return raw.replace(/\\u\{([0-9a-fA-F]+)\}|\\u([0-9a-fA-F]{4})/g, (match, long, short) => {
    return String.fromCodePoint(parseInt(long ?? short, 16))
  })
}

function writeName (state, node, name) {
  const isAsWritten = node.raw != null && unescape(node.raw) === name
  state.write(isAsWritten ? node.raw : name, node)
}

function Identifier (node, state) {
  if (node.spacing !== undefined) return state.generator.SpacedIdentifier(node, state)
  if (node.decorators) {
    for (const decorator of node.decorators) {
      writeNode(state, decorator)
      state.write(' ')
    }
  }
  writeName(state, node, node.name)
  if (node.optional) state.write('?')
  if (node.typeAnnotation) writeNode(state, node.typeAnnotation)
}

function PrivateIdentifier (node, state) {
  writeName(state, node, `#${node.name}`)
}

function RegExpLiteral (node, state) {
  state.write(`/${node.regex.pattern}/${node.regex.flags}`, node)
}

function textOfValue (value) {
  if (value === Infinity) return '1e999'
  if (value === -Infinity) return '-1e999'
  return JSON.stringify(value)
}

function Literal (node, state) {
  if (typeof node.value === 'string') state.write(quoteString(state, node), node)
  else if (node.raw != null) state.write(node.raw, node)
  else if (node.regex != null) state.generator.RegExpLiteral(node, state)
  else if (node.bigint != null) state.write(`${node.bigint}n`, node)
  else state.write(textOfValue(node.value), node)
}

module.exports = {
  ArrowFunctionExpression,
  ThisExpression,
  Super,
  RestElement,
  SpreadElement: RestElement,
  YieldExpression,
  AwaitExpression,
  TemplateLiteral,
  TemplateElement,
  TaggedTemplateExpression,
  ArrayExpression,
  ArrayPattern: ArrayExpression,
  ObjectExpression,
  ObjectPattern,
  SequenceExpression,
  ParenthesizedExpression,
  UnaryExpression,
  UpdateExpression,
  AssignmentExpression,
  AssignmentPattern,
  BinaryExpression,
  LogicalExpression: BinaryExpression,
  ConditionalExpression,
  NewExpression,
  CallExpression,
  ChainExpression,
  MemberExpression,
  MetaProperty,
  Identifier,
  PrivateIdentifier,
  Literal,
  RegExpLiteral
}
