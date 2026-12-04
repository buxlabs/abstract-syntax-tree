const childrenOf = require('./childrenOf')
const visitorKeys = require('./visitorKeys')

function fieldsOf (node, type, keys, fallback) {
  if (Array.isArray(keys[type])) return keys[type]
  if (fallback === 'iteration') return Object.keys(node)
  if (typeof fallback === 'function') return fallback(node)
  throw new Error(`Unknown node type ${type}.`)
}

module.exports = function walkTree (root, visitor, { parentOfRoot, apply, follows }) {
  const keys = visitor.keys ? { ...visitorKeys, ...visitor.keys } : visitorKeys
  const pending = [{ entry: root }]
  const ancestors = []
  let current = null
  let signal = null

  const context = {
    skip: () => { signal = 'skip' },
    break: () => { signal = 'break' },
    remove: () => { signal = 'remove' },
    current: () => current.node,
    type: () => current.node.type || current.wrap,
    parents: () => ancestors.map((ancestor) => ancestor.node),
    path: () => current.path && ancestors.concat(current).flatMap((entry) => entry.path || [])
  }

  function call (callback, entry) {
    current = entry
    signal = null
    if (!callback) return
    const parent = ancestors.length > 0 ? ancestors[ancestors.length - 1].node : parentOfRoot(entry)
    const result = callback.call(context, entry.node, parent)
    apply(entry, result, signal, pending)
  }

  function expand (entry) {
    const type = entry.node.type || entry.wrap
    const fields = fieldsOf(entry.node, type, keys, visitor.fallback)
    const children = childrenOf(entry.node, type, fields)
    for (let index = children.length - 1; index >= 0; index -= 1) {
      if (follows(children[index].node, ancestors)) pending.push({ entry: children[index] })
    }
  }

  while (pending.length > 0) {
    const { entry, leaving } = pending.pop()
    if (leaving) {
      ancestors.pop()
      call(visitor.leave, entry)
      if (signal === 'break') return
      continue
    }
    if (!entry.node) continue
    call(visitor.enter, entry)
    if (signal === 'break') return
    if (!entry.node) continue
    pending.push({ entry, leaving: true })
    ancestors.push(entry)
    if (signal !== 'skip') expand(entry)
  }
}
