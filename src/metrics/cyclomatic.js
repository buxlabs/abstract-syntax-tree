const children = require('./children')

const BRANCHES = new Set([
  'IfStatement',
  'ConditionalExpression',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
  'CatchClause'
])

const LOGICAL_ASSIGNMENTS = new Set(['&&=', '||=', '??='])

function decision (node) {
  if (BRANCHES.has(node.type)) return true
  if (node.type === 'SwitchCase') return node.test !== null
  if (node.type === 'LogicalExpression') return true
  if (node.type === 'AssignmentExpression') return LOGICAL_ASSIGNMENTS.has(node.operator)
  return false
}

module.exports = function cyclomatic (tree) {
  let total = 1
  const stack = [tree]
  while (stack.length) {
    const node = stack.pop()
    if (decision(node)) total++
    stack.push(...children(node))
  }
  return total
}
