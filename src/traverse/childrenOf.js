const OBJECTS = new Set(['ObjectExpression', 'ObjectPattern'])

function isNode (value) {
  return value !== null && typeof value === 'object' && typeof value.type === 'string'
}

module.exports = function childrenOf (node, type, fields) {
  const children = []
  for (const field of fields) {
    const value = node[field]
    if (Array.isArray(value)) {
      const wrap = field === 'properties' && OBJECTS.has(type) ? 'Property' : null
      value.forEach((item, key) => {
        if (item && (wrap || isNode(item))) {
          children.push({ node: item, wrap, holder: value, key, path: [field, key] })
        }
      })
    } else if (isNode(value)) {
      children.push({ node: value, holder: node, key: field, path: [field] })
    }
  }
  return children
}
