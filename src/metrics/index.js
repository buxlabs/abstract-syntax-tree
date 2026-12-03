const parse = require('../parse')
const cognitive = require('./cognitive')
const cyclomatic = require('./cyclomatic')
const depth = require('./depth')
const cohesion = require('./cohesion')

module.exports = function metrics (tree) {
  const node = typeof tree === 'string' ? parse(tree) : tree
  return {
    complexity: {
      cognitive: cognitive(node),
      cyclomatic: cyclomatic(node)
    },
    depth: depth(node),
    cohesion: cohesion(node)
  }
}
