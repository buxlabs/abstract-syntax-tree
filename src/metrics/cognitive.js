const children = require('./children')

const LOOPS = new Set(['ForStatement', 'ForInStatement', 'ForOfStatement', 'WhileStatement', 'DoWhileStatement'])
const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])

// Cognitive complexity (SonarSource): how hard code is to follow rather than
// how many paths it has. Breaks in the linear flow cost one each, and cost
// more the deeper they sit. `else` and `else if` cost a flat one, a `switch`
// costs one however many cases it has, and a run of the same logical operator
// costs one. A function nests what it contains only when it is itself inside
// another function, so top level callbacks are scored like the code around
// them. Recursion is not counted.
module.exports = function cognitive (tree) {
  let total = 0

  function visitAll (nodes, nesting, inside) {
    for (const node of nodes) visit(node, nesting, inside)
  }

  // Everything but the body is evaluated at the structure's own level.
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

  // The operators of a nested logical expression read left to right as one
  // sequence; parentheses and other operators start a new one.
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
