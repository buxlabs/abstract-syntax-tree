const { traverse } = require('../traverse/estraverse')
const visitorKeys = require('./visitorKeys')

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
    keys: visitorKeys,
    fallback: 'iteration'
  })
}
