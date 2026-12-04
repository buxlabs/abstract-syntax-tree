const { text } = require('./exports')

function signature (attributes) {
  return JSON.stringify(attributes.map((attribute) => [text(attribute.key), attribute.value.value]).sort())
}

function collect (modules) {
  const result = new Map()
  for (const module of modules) {
    for (const { id, specifier, node } of module.dependencies) {
      if (id) continue
      const attributes = node.attributes || []
      const known = result.get(specifier)
      if (known && signature(known) !== signature(attributes)) {
        throw new Error(`"${specifier}" is imported with different attributes`)
      }
      result.set(specifier, attributes)
    }
  }
  return result
}

function attach (nodes, collected) {
  for (const node of nodes) {
    if (!node.source) continue
    const attributes = collected.get(node.source.value)
    if (attributes && attributes.length > 0) node.attributes = attributes
  }
}

module.exports = { collect, attach }
