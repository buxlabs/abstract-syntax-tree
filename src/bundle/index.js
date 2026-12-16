const graph = require('../graph')
const scope = require('../scope')
const prune = require('../prune')
const program = require('../program')
const unshorthand = require('../rename/unshorthand')
const prepare = require('./exports')
const attributes = require('./attributes')
const relocate = require('./relocate')
const { declare, connect } = require('./link')
const { sanitize, names } = require('./deconflict')
const { resolve, text, keys, forwarded, undecidable } = require('./exports')

const KINDS = {
  ImportDefaultSpecifier: 'ImportDefaultSpecifier',
  ImportNamespaceSpecifier: 'ImportNamespaceSpecifier'
}

function key (exported) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(exported)
    ? { type: 'Identifier', name: exported }
    : { type: 'Literal', value: exported }
}

function declaration (source, entries) {
  return {
    type: 'ImportDeclaration',
    source: { type: 'Literal', value: source },
    specifiers: entries.map((entry) => {
      const local = { type: 'Identifier', name: entry.local }
      const type = KINDS[entry.specifier.type]
      if (type) return { type, local }
      return { type: 'ImportSpecifier', imported: key(text(entry.specifier.imported)), local }
    })
  }
}

function requested (module, modules, seen = new Set()) {
  if (seen.has(module.id)) return []
  seen.add(module.id)
  return module.dependencies.flatMap((dependency) => {
    if (dependency.id) return requested(modules.get(dependency.id), modules, seen)
    return [{ source: dependency.specifier, phased: Boolean(dependency.node.phase) }]
  })
}

function defaultsFirst (entries) {
  const isDefault = (entry) => entry.specifier.type === 'ImportDefaultSpecifier'
  return [...entries.filter(isDefault), ...entries.filter((entry) => !isDefault(entry))]
}

function typeDeclarations (source, entries) {
  return entries.map((entry) => ({ ...declaration(source, [entry]), importKind: 'type' }))
}

function plainDeclarations (source, unordered) {
  const types = unordered.filter((entry) => entry.typeOnly)
  if (types.length === 0) return valueDeclarations(source, unordered)
  const values = unordered.filter((entry) => !entry.typeOnly)
  const head = values.length > 0 ? valueDeclarations(source, values) : []
  return [...head, ...typeDeclarations(source, types)]
}

function valueDeclarations (source, unordered) {
  const entries = defaultsFirst(unordered)
  const namespaces = entries.filter((entry) => entry.specifier.type === 'ImportNamespaceSpecifier')
  const others = entries.filter((entry) => !namespaces.includes(entry))
  const mixed = namespaces.length > 0 &&
    others.some((entry) => entry.specifier.type === 'ImportSpecifier')
  if (!mixed) return [declaration(source, entries)]
  return [declaration(source, namespaces), declaration(source, others)]
}

function declarations ({ source, phased }, prologue) {
  const entries = prologue.filter((entry) => entry.source === source && Boolean(entry.phase) === phased)
  if (!phased) return plainDeclarations(source, entries)
  return entries.map((entry) => ({ ...declaration(source, [entry]), phase: entry.phase }))
}

function firsts (requests) {
  const result = new Map()
  for (const request of requests) {
    const key = JSON.stringify(request)
    if (!result.has(key)) result.set(key, request)
  }
  return [...result.values()]
}

function imports (prologue, requests, forwards) {
  const result = []
  for (const request of firsts(requests).reverse()) {
    const nodes = declarations(request, prologue)
    const isBare = !request.phased && nodes[0].specifiers.length === 0
    if (isBare && forwards.has(request.source) && result.every((node) => node.phase)) continue
    result.unshift(...nodes)
  }
  return result
}

function reexport (source, specifiers) {
  return {
    type: 'ExportNamedDeclaration',
    declaration: null,
    source: source === null ? null : { type: 'Literal', value: source },
    specifiers
  }
}

function exports (entry, lookup, sources) {
  const locals = []
  const packages = new Map()
  const specifier = (local, exported) => ({ type: 'ExportSpecifier', local, exported: key(exported) })

  for (const exported of keys(entry, lookup)) {
    const result = resolve(entry, exported, lookup)
    if (result && result.ambiguous) continue
    if (result && result.unknown) throw undecidable(exported, result.unknown)
    if (result && result.external) {
      if (!packages.has(result.source)) packages.set(result.source, [])
      packages.get(result.source).push(specifier(key(result.imported), exported))
      continue
    }
    const local = result && result.module.finals.get(result.local)
    if (!local) throw new Error(`Cannot resolve "${exported}" exported by "${entry.id}"`)
    locals.push(specifier({ type: 'Identifier', name: local }, exported))
  }

  const stars = [...new Set(forwarded(entry, lookup))].map((source) => ({
    type: 'ExportAllDeclaration',
    exported: null,
    source: { type: 'Literal', value: source }
  }))
  const named = [...packages].map(([source, specifiers]) => reexport(source, specifiers))
  const position = (node) => sources.indexOf(node.source.value)
  const result = [...stars, ...named].sort((a, b) => position(a) - position(b))
  if (locals.length > 0) result.push(reexport(null, locals))
  return result
}

module.exports = function bundle (tree, options = {}) {
  const result = graph(tree, options)
  if (options.cycles === 'throw' && result.cycles.length > 0) {
    const [cycle] = result.cycles
    throw new Error(`Circular dependency: ${cycle.join(' -> ')}`)
  }

  const modules = result.order.map((id) => result.modules.get(id))
  relocate(result.entry, modules)
  const collected = attributes.collect(modules)

  for (const module of modules) {
    prepare(module, `${sanitize(module.id)}_default`)
    module.finals = new Map()
  }
  for (const module of modules) {
    module.scope = scope(module.tree)
  }

  const { reserved, all } = names(modules)
  const used = new Set(reserved)
  const externals = new Map()
  const prologue = []

  const context = { used, all, modules: result.modules, externals, prologue, options }
  for (const module of modules) declare(module, context)
  for (const module of modules) connect(module, context)

  const entry = result.modules.get(result.entry)
  const lookup = (from, source) => {
    const dependency = from.dependencies.find((item) => item.specifier === source && item.id)
    return dependency ? result.modules.get(dependency.id) : null
  }

  const requests = requested(entry, result.modules)
  const sources = [...new Set(requests.filter(({ phased }) => !phased).map(({ source }) => source))]
  const forwards = exports(entry, lookup, sources)
  const loaded = new Set(forwards.map((node) => node.source && node.source.value))

  const head = imports(prologue, requests, loaded)
  attributes.attach([...head, ...forwards], collected)

  const body = [...head]
  for (const module of modules) body.push(...module.tree.body)
  body.push(...forwards)

  const output = program(body)
  unshorthand(output)
  if (options.treeshake !== false) prune(output)
  return output
}
