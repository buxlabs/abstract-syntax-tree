const rename = require('../rename')
const namespace = require('./namespace')
const { allocate, sanitize } = require('./deconflict')
const { text, resolve, keys, forwarded, undecidable } = require('./exports')

function specifiers (module) {
  const result = []
  for (const node of module.tree.body) {
    if (node.type !== 'ImportDeclaration') continue
    for (const specifier of node.specifiers) {
      result.push({
        node,
        specifier,
        binding: module.scope.getBinding(specifier.local.name),
        source: node.source.value,
        typeOnly: node.importKind === 'type' || specifier.importKind === 'type'
      })
    }
  }
  return result
}

function imported (specifier) {
  if (specifier.type === 'ImportDefaultSpecifier') return 'default'
  if (specifier.type === 'ImportNamespaceSpecifier') return '*'
  return text(specifier.imported)
}

function identifier (node, value) {
  for (const key of Object.keys(node)) delete node[key]
  node.type = 'Identifier'
  node.name = value
}

function member (reference) {
  const parent = reference.parent
  return parent &&
    parent.type === 'MemberExpression' &&
    !parent.computed &&
    parent.object === reference.identifier
    ? parent
    : null
}

function clear (module, references, to, context) {
  const conflicts = new Set()
  for (const reference of references) {
    let current = reference.scope
    while (current && current !== module.scope) {
      const existing = current.getBinding(to) || current.getTypeBinding(to)
      if (existing) conflicts.add(existing)
      current = current.parent
    }
  }
  for (const conflict of conflicts) {
    rename(module.tree, conflict.name, allocate(conflict.name, context.used, context.all), {
      scope: conflict.scope
    })
  }
}

function move (module, binding, to, context) {
  const from = binding.name
  if (from !== to) {
    clear(module, binding.references, to, context)
    rename(module.tree, from, to, { scope: module.scope })
  }
  module.finals.set(from, to)
}

function redirect (module, binding, to, context) {
  clear(module, binding.references, to, context)
  for (const reference of binding.references) reference.identifier.name = to
  module.finals.set(binding.name, to)
}

function external (source, specifier, name, context, phase = null, typeOnly = false) {
  const { used, all, externals, prologue } = context
  const key = JSON.stringify(typeOnly ? [phase, imported(specifier), 'type'] : [phase, imported(specifier)])
  let registry = externals.get(source)
  if (!registry) {
    registry = new Map()
    externals.set(source, registry)
  }
  let local = registry.get(key)
  if (local === undefined) {
    local = allocate(name, used, all)
    registry.set(key, local)
    prologue.push({ source, specifier, local, phase, typeOnly })
  }
  return local
}

function specifier (name) {
  if (name === 'default') return { type: 'ImportDefaultSpecifier' }
  return { type: 'ImportSpecifier', imported: { type: 'Identifier', name } }
}

function declare (module, context) {
  const { used, all } = context
  module.links = specifiers(module)
  const skip = new Set(module.links.map((item) => item.binding))
  const types = module.scope.typeBindings.filter((binding) => !module.scope.getBinding(binding.name))
  for (const binding of [...module.scope.bindings, ...types]) {
    if (skip.has(binding) || binding.kind === 'implicit') continue
    move(module, binding, allocate(binding.name, used, all), context)
  }
  return module
}

function connect (module, context) {
  const { used, all, modules, options } = context

  const lookup = (from, source) => {
    const dependency = from.dependencies.find((item) => item.specifier === source && item.id)
    return dependency ? modules.get(dependency.id) : null
  }

  const final = (result, exported, source, local) => {
    if (!result) throw new Error(`"${exported}" is not exported by "${source}"`)
    if (result.ambiguous) {
      throw new Error(`"${exported}" is exported by more than one module through "${source}"`)
    }
    if (result.unknown) throw undecidable(exported, result.unknown)
    if (result.external) {
      return external(result.source, specifier(result.imported), local, context)
    }
    const name = result.module.finals.get(result.local)
    if (name === undefined) throw new Error(`Cannot resolve "${exported}" from "${source}"`)
    return name
  }

  const exported = new Set()
  for (const entry of module.exports.values()) {
    if (entry.kind === 'local') exported.add(entry.local)
  }

  for (const item of module.links) {
    const candidates = module.dependencies.filter((entry) => entry.specifier === item.source)
    const dependency = candidates.find((entry) => entry.id) || candidates[0]

    if (!dependency.id) {
      const local = external(item.source, item.specifier, item.binding.name, context, item.node.phase, item.typeOnly)
      redirect(module, item.binding, local, context)
      continue
    }

    const target = modules.get(dependency.id)

    if (item.specifier.type === 'ImportNamespaceSpecifier') {
      const entries = keys(target, lookup).map((name) => ({
        exported: name,
        local: final(resolve(target, name, lookup), name, dependency.id, sanitize(name))
      }))
      const accesses = item.binding.references.map(member)
      const stars = [...new Set(forwarded(target, lookup))]
      const answerable = (access) => access !== null &&
        (stars.length === 0 || entries.some((entry) => entry.exported === text(access.property)))

      if (
        options.namespace !== 'object' &&
        !exported.has(item.binding.name) &&
        accesses.every(answerable)
      ) {
        for (const [index, access] of accesses.entries()) {
          const property = text(access.property)
          const entry = entries.find((candidate) => candidate.exported === property)
          if (!entry) throw new Error(`"${property}" is not exported by "${dependency.id}"`)
          clear(module, [item.binding.references[index]], entry.local, context)
          identifier(access, entry.local)
        }
        continue
      }

      const local = allocate(item.binding.name, used, all)
      redirect(module, item.binding, local, context)
      const packages = stars.map((source) =>
        external(source, { type: 'ImportNamespaceSpecifier' }, `${sanitize(source)}_ns`, context)
      )
      module.tree.body.unshift(namespace(local, entries, packages))
      continue
    }

    const wanted = imported(item.specifier)
    const result = resolve(target, wanted, lookup)
    redirect(module, item.binding, final(result, wanted, dependency.id, item.binding.name), context)
  }

  module.tree.body = module.tree.body.filter((node) => node.type !== 'ImportDeclaration')
  return module
}

module.exports = { declare, connect, imported }
