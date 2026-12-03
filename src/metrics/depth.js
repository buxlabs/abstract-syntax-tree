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

// Control flow nests; functions and blocks are transparent, so a callback
// inside a loop is as deep as the loop around it. An `else if` continues the
// chain it belongs to rather than nesting inside it.
module.exports = function depth (tree) {
  let deepest = 0

  function visit (node, level, parent) {
    const chained = node.type === 'IfStatement' && parent && parent.type === 'IfStatement' && parent.alternate === node
    if (NESTING.has(node.type) && !chained) level++
    if (level > deepest) deepest = level
    for (const child of children(node)) visit(child, level, node)
  }

  visit(tree, 0, null)
  return deepest
}
