const OBJECTS = new Set(['ObjectExpression', 'ObjectPattern'])

function isNode (value) {
  return value !== null && typeof value === 'object' && typeof value.type === 'string'
}

function addItems (children, type, field, value) {
  const wrap = field === 'properties' && OBJECTS.has(type) ? 'Property' : null
  for (let key = 0; key < value.length; key++) {
    const item = value[key]
    if (item && (wrap || isNode(item))) {
      children.push({ node: item, wrap, holder: value, key, path: [field, key] })
    }
  }
}

module.exports = function childrenOf (node, type, fields) {
  const children = []
  for (let index = 0; index < fields.length; index++) {
    const field = fields[index]
    const value = node[field]
    if (value === undefined || value === null) continue
    if (Array.isArray(value)) addItems(children, type, field, value)
    else if (isNode(value)) children.push({ node: value, holder: node, key: field, path: [field] })
  }
  return children
}
