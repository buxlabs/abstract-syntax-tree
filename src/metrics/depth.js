const children = require('./children')

const NESTING = new Set([
  'IfStatement',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
  'SwitchStatement',
  'TryStatement'
])

module.exports = function depth (tree, skip = () => false) {
  let deepest = 0

  function visit (node, level, parent) {
    if (skip(node)) return
    const chained = node.type === 'IfStatement' && parent && parent.type === 'IfStatement' && parent.alternate === node
    if (NESTING.has(node.type) && !chained) level++
    if (level > deepest) deepest = level
    for (const child of children(node)) visit(child, level, node)
  }

  visit(tree, 0, null)
  return deepest
}
