const walk = require('../walk')

module.exports = function unshorthand (tree) {
  walk(tree, (node) => {
    if (node.type !== 'Property' || !node.shorthand) return
    const local = node.value.type === 'AssignmentPattern' ? node.value.left : node.value
    if (local.type === 'Identifier' && node.key.name !== local.name) {
      node.shorthand = false
    }
  })
  return tree
}
