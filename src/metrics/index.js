const parse = require('../parse')
const cognitive = require('./cognitive')
const cyclomatic = require('./cyclomatic')
const depth = require('./depth')
const cohesion = require('./cohesion')
const functions = require('./functions')

module.exports = function metrics (tree, options = {}) {
  const node = typeof tree === 'string' ? parse(tree, { loc: Boolean(options.functions), typescript: Boolean(options.typescript) }) : tree
  const result = {
    complexity: {
      cognitive: cognitive(node),
      cyclomatic: cyclomatic(node)
    },
    depth: depth(node),
    cohesion: cohesion(node)
  }
  if (options.functions) result.functions = functions(node)
  return result
}
