const graph = require('../graph')
const scope = require('../scope')
const prune = require('../prune')
const program = require('../program')
const unshorthand = require('../rename/unshorthand')
const prepare = require('./exports')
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

// Every package the modules ask for, in the order they would have been loaded.
function requested (module, modules, seen = new Set()) {
  if (seen.has(module.id)) return []
  seen.add(module.id)
  return module.dependencies.flatMap((dependency) => {
    if (dependency.external) return [dependency.specifier]
    return dependency.id ? requested(modules.get(dependency.id), modules, seen) : []
  })
}

// Rebuilds the external imports, one declaration per source. The syntax has no
// way to name a namespace next to named imports, so a source that needs both
// gets a second declaration for the namespace.
function declarations (source, entries) {
  const namespaces = entries.filter((entry) => entry.specifier.type === 'ImportNamespaceSpecifier')
  const others = entries.filter((entry) => !namespaces.includes(entry))
  const mixed = namespaces.length > 0 &&
    others.some((entry) => entry.specifier.type === 'ImportSpecifier')
  if (!mixed) return [declaration(source, entries)]
  return [declaration(source, namespaces), declaration(source, others)]
}

// A package that nothing is imported from is still loaded for its side effects.
// One that the bundle forwards from is loaded by doing so, and only needs an
// import of its own when a later package would otherwise be loaded ahead of it.
function imports (prologue, sources, forwards) {
  const grouped = new Map(sources.map((source) => [source, []]))
  for (const entry of prologue) {
    if (!grouped.has(entry.source)) grouped.set(entry.source, [])
    grouped.get(entry.source).push(entry)
  }
  const result = []
  for (const [source, entries] of [...grouped].reverse()) {
    if (result.length === 0 && entries.length === 0 && forwards.has(source)) continue
    result.unshift(...declarations(source, entries))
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

// The entry's own exports are stripped with everyone else's and re-emitted here,
// because deconflicting can rename the binding behind a public name. What comes
// from a package has no binding in the bundle, so it is forwarded from there, in
// the order the packages are to be loaded.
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
    // A binding is always an identifier, whatever characters it is made of.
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
    const dependency = from.dependencies.find((item) => item.specifier === source)
    return dependency && dependency.id ? result.modules.get(dependency.id) : null
  }

  const sources = [...new Set(requested(entry, result.modules))]
  const forwards = exports(entry, lookup, sources)
  const loaded = new Set(forwards.map((node) => node.source && node.source.value))

  const body = [...imports(prologue, sources, loaded)]
  for (const module of modules) body.push(...module.tree.body)
  body.push(...forwards)

  const output = program(body)
  unshorthand(output)
  if (options.treeshake !== false) prune(output)
  return output
}
