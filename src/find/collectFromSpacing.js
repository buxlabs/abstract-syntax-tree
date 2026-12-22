const generate = require('../generate')
const defaultGenerator = require('../generate/generator')

module.exports = function collectFromSpacing (tree, type) {
  const nodes = []
  const collect = (node) => {
    nodes.push(node)
  }
  generate(tree, { generator: { ...defaultGenerator, [type]: collect } })
  return nodes
}
