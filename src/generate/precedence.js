const OPERATOR_PRECEDENCE = {
  '||': 2,
  '??': 3,
  '&&': 4,
  '|': 5,
  '^': 6,
  '&': 7,
  '==': 8,
  '!=': 8,
  '===': 8,
  '!==': 8,
  as: 8.5,
  satisfies: 8.5,
  '<': 9,
  '>': 9,
  '<=': 9,
  '>=': 9,
  in: 9,
  instanceof: 9,
  '<<': 10,
  '>>': 10,
  '>>>': 10,
  '+': 11,
  '-': 11,
  '*': 12,
  '%': 12,
  '/': 12,
  '**': 13
}

const NEEDS_PARENTHESES = 17

const EXPRESSIONS_PRECEDENCE = {
  ArrayExpression: 20,
  TaggedTemplateExpression: 20,
  ThisExpression: 20,
  Identifier: 20,
  PrivateIdentifier: 20,
  Literal: 18,
  TemplateLiteral: 20,
  Super: 20,
  SequenceExpression: 20,
  ParenthesizedExpression: 20,
  MemberExpression: 19,
  ChainExpression: 19,
  CallExpression: 19,
  NewExpression: 19,
  ArrowFunctionExpression: NEEDS_PARENTHESES,
  ClassExpression: NEEDS_PARENTHESES,
  FunctionExpression: NEEDS_PARENTHESES,
  ObjectExpression: NEEDS_PARENTHESES,
  UpdateExpression: 16,
  UnaryExpression: 15,
  AwaitExpression: 15,
  BinaryExpression: 14,
  LogicalExpression: 13,
  ConditionalExpression: 4,
  AssignmentExpression: 3,
  YieldExpression: 2,
  RestElement: 1,
  TSAsExpression: 14,
  TSSatisfiesExpression: 14,
  TSTypeAssertion: 15,
  TSNonNullExpression: 19,
  TSInstantiationExpression: 19
}

const OPERATORS_OF_ASSERTIONS = { TSAsExpression: 'as', TSSatisfiesExpression: 'satisfies' }

function operatorOf (node) {
  return node.operator ?? OPERATORS_OF_ASSERTIONS[node.type]
}

const { UnaryExpression: UNARY, BinaryExpression: BINARY, LogicalExpression: LOGICAL } = EXPRESSIONS_PRECEDENCE

function isLooser (state, node, type) {
  const precedence = state.expressionsPrecedence[node.type]
  return precedence === NEEDS_PARENTHESES || precedence < state.expressionsPrecedence[type]
}

function needsParentheses (state, node, parent, isRightHand) {
  const inner = state.expressionsPrecedence[node.type]
  if (inner === NEEDS_PARENTHESES) return true
  const outer = state.expressionsPrecedence[parent.type]
  if (inner !== outer) {
    const isUnaryBase = !isRightHand && inner === UNARY && outer === BINARY && parent.operator === '**'
    return isUnaryBase || inner < outer
  }
  if (inner !== LOGICAL && inner !== BINARY) return false
  if (node.operator === '**' && parent.operator === '**') return !isRightHand
  if (inner === LOGICAL && (node.operator === '??' || parent.operator === '??')) return true
  if (isRightHand) return OPERATOR_PRECEDENCE[operatorOf(node)] <= OPERATOR_PRECEDENCE[parent.operator]
  return OPERATOR_PRECEDENCE[operatorOf(node)] < OPERATOR_PRECEDENCE[parent.operator]
}

module.exports = { EXPRESSIONS_PRECEDENCE, NEEDS_PARENTHESES, isLooser, needsParentheses }
