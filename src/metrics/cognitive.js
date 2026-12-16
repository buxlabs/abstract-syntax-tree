const children = require('./children')

const LOOPS = new Set(['ForStatement', 'ForInStatement', 'ForOfStatement', 'WhileStatement', 'DoWhileStatement'])
const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])

module.exports = function cognitive (tree, skip = () => false) {
  let total = 0

  function visitAll (nodes, nesting, inside) {
    for (const node of nodes) visit(node, nesting, inside)
  }

  function visitStructure (node, body, nesting, inside) {
    for (const child of children(node)) {
      visit(child, child === body ? nesting + 1 : nesting, inside)
    }
  }

  function visitIf (node, nesting, inside, chained) {
    total += chained ? 1 : 1 + nesting
    visit(node.test, nesting, inside)
    visit(node.consequent, nesting + 1, inside)
    if (!node.alternate) return
    if (node.alternate.type === 'IfStatement') {
      visitIf(node.alternate, nesting, inside, true)
    } else {
      total++
      visit(node.alternate, nesting + 1, inside)
    }
  }

  function visitLogical (node, nesting, inside) {
    const operators = []
    const operands = []
    const flatten = (value) => {
      if (value.type !== 'LogicalExpression') return operands.push(value)
      flatten(value.left)
      operators.push(value.operator)
      flatten(value.right)
    }
    flatten(node)
    total += operators.filter((operator, index) => operator !== operators[index - 1]).length
    visitAll(operands, nesting, inside)
  }

  function visit (node, nesting, inside) {
    if (skip(node)) return
    if (node.type === 'IfStatement') return visitIf(node, nesting, inside, false)
    if (node.type === 'LogicalExpression') return visitLogical(node, nesting, inside)

    if (node.type === 'ConditionalExpression') {
      total += 1 + nesting
      visit(node.test, nesting, inside)
      visitAll([node.consequent, node.alternate], nesting + 1, inside)
      return
    }
    if (LOOPS.has(node.type)) {
      total += 1 + nesting
      return visitStructure(node, node.body, nesting, inside)
    }
    if (node.type === 'CatchClause') {
      total += 1 + nesting
      return visitStructure(node, node.body, nesting, inside)
    }
    if (node.type === 'SwitchStatement') {
      total += 1 + nesting
      visit(node.discriminant, nesting, inside)
      visitAll(node.cases, nesting + 1, inside)
      return
    }
    if ((node.type === 'BreakStatement' || node.type === 'ContinueStatement') && node.label) {
      total++
      return
    }
    if (FUNCTIONS.has(node.type)) {
      return visitAll(children(node), inside ? nesting + 1 : nesting, true)
    }

    visitAll(children(node), nesting, inside)
  }

  visit(tree, 0, false)
  return total
}
