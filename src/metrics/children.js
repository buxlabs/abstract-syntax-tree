const SKIP_KEYS = new Set(['type', 'loc', 'range', 'start', 'end'])

module.exports = function children (node) {
  const list = []
  for (const key in node) {
    if (SKIP_KEYS.has(key)) continue
    const value = node[key]
    if (Array.isArray(value)) {
      for (const child of value) {
        if (child && typeof child.type === 'string') list.push(child)
      }
    } else if (value && typeof value.type === 'string') {
      list.push(value)
    }
  }
  return list
}
