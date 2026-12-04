const walkTree = require('./walkTree')

function detach (entry) {
  entry.holder = [entry.node]
  entry.key = 0
}

function splice (entry, replacements, pending) {
  const { node, holder, key } = entry
  if (!Array.isArray(holder)) {
    if (replacements.length > 0) {
      throw new Error(`Cannot replace the ${node.type} node with a list because it is not in a list`)
    }
    holder[key] = null
    detach(entry)
    return
  }
  holder.splice(key, 1, ...replacements)
  for (const { entry: other } of pending) {
    if (other.holder === holder && other.key > key) other.key += replacements.length - 1
  }
  const position = replacements.indexOf(node)
  if (position < 0) detach(entry)
  else entry.key = key + position
}

function apply (entry, replacement, signal, pending) {
  if (Array.isArray(replacement)) {
    splice(entry, replacement, pending)
  } else if (replacement !== undefined) {
    entry.holder[entry.key] = replacement
    entry.node = replacement
  }
  if (signal === 'remove') {
    splice(entry, [], pending)
    entry.node = null
  }
}

module.exports = function replace (tree, visitor) {
  const outer = { root: tree }
  walkTree({ node: tree, holder: outer, key: 'root', path: null }, visitor, {
    parentOfRoot: (entry) => entry.node,
    apply,
    follows: () => true
  })
  return outer.root
}
