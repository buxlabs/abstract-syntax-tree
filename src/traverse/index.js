const walkTree = require('./walkTree')

function isNotOpen (node, ancestors) {
  return !ancestors.some((ancestor) => ancestor.node === node)
}

module.exports = function traverse (tree, visitor) {
  walkTree({ node: tree, path: null }, visitor, {
    parentOfRoot: () => null,
    apply: () => {},
    follows: isNotOpen
  })
}
