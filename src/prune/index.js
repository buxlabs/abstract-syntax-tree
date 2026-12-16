const scope = require('../scope')
const remove = require('../remove')
const walk = require('../walk')
const isPure = require('./isPure')

const DECLARATION_KINDS = new Set(['var', 'let', 'const'])

const STATEMENT_LISTS = new Set(['Program', 'BlockStatement', 'StaticBlock', 'SwitchCase'])

function collectSafe (tree) {
  const nodes = new Set()
  walk(tree, (node, parent) => {
    if (!parent || !STATEMENT_LISTS.has(parent.type)) return
    if (node.type === 'FunctionDeclaration' || (node.type === 'TSDeclareFunction' && !node.declare)) {
      nodes.add(node)
    } else if (node.type === 'VariableDeclaration' && !node.declare) {
      for (const declarator of node.declarations) nodes.add(declarator)
    }
  })
  return nodes
}

function collectExported (tree) {
  const nodes = new Set()
  walk(tree, (node) => {
    if (node.type === 'ExportNamedDeclaration' && node.declaration) {
      const declaration = node.declaration
      if (declaration.type === 'VariableDeclaration') {
        for (const declarator of declaration.declarations) nodes.add(declarator)
      } else {
        nodes.add(declaration)
      }
    } else if (node.type === 'ExportDefaultDeclaration') {
      nodes.add(node.declaration)
    }
  })
  return nodes
}

function prunable (binding, exported, safe) {
  if (binding.referenced) return false
  if (!safe.has(binding.node)) return false
  if (exported.has(binding.node)) return false
  if (binding.kind === 'function') return true
  if (DECLARATION_KINDS.has(binding.kind)) {
    return binding.node.id.type === 'Identifier' && isPure(binding.node.init)
  }
  return false
}

function functionsByName (nodes) {
  const result = new Map()
  for (const node of nodes) {
    if (node.id && (node.type === 'FunctionDeclaration' || node.type === 'TSDeclareFunction')) {
      result.set(node.id, node)
    }
  }
  return result
}

function declarationsOf (binding, exported, safe, functions) {
  if (binding.node.type !== 'TSDeclareFunction') return [binding.node]
  const nodes = binding.declarations.map((identifier) => functions.get(identifier))
  const removable = nodes.every((node) => node && safe.has(node) && !exported.has(node))
  return removable ? nodes : []
}

function collect (node, exported, safe, functions, nodes) {
  for (const binding of node.bindings) {
    if (!prunable(binding, exported, safe)) continue
    for (const declaration of declarationsOf(binding, exported, safe, functions)) nodes.add(declaration)
  }
  for (const child of node.children) collect(child, exported, safe, functions, nodes)
}

function size (tree) {
  let count = 0
  walk(tree, () => {
    count += 1
  })
  return count
}

module.exports = function prune (tree) {
  while (true) {
    const root = scope(tree)
    const exported = collectExported(tree)
    const safe = collectSafe(tree)
    const nodes = new Set()
    collect(root, exported, safe, functionsByName(safe), nodes)
    if (nodes.size === 0) break
    const before = size(tree)
    remove(tree, (node) => (nodes.has(node) ? null : node))
    /* node:coverage disable */
    if (size(tree) >= before) break
    /* node:coverage enable */
  }
  return tree
}
