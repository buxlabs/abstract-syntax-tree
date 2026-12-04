const traverse = require('../traverse')

module.exports = function visit (tree, callback) {
  const ancestors = []
  traverse(tree, {
    enter (node, parent) {
      if (parent != null) ancestors.unshift(parent)
      if (callback(node, ancestors) === false) this.break()
    },
    leave () {
      ancestors.shift()
    },
    fallback: 'iteration'
  })
}
