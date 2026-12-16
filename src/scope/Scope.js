const Binding = require('./Binding')

const KINDS_THAT_ARE_TYPES = new Set(['class', 'enum', 'import'])

const KINDS_THAT_HOLD_TYPES = new Set(['namespace', 'enum', 'import', 'class'])

module.exports = class Scope {
  constructor (type, node, parent) {
    this.type = type
    this.node = node
    this.parent = parent || null
    this.children = []
    this.bindings = []
    this.typeBindings = []
    this.references = []
    this.globals = []
    this.typeGlobals = []
    if (parent) {
      parent.children.push(this)
    }
  }

  get root () {
    return this.parent ? this.parent.root : this
  }

  get variableScope () {
    if (this.type === 'module' || this.type === 'global' || this.type === 'function' || this.type === 'namespace') {
      return this
    }
    return this.parent ? this.parent.variableScope : this
  }

  declare (name, kind, identifier, node) {
    let binding = this.getBinding(name)
    if (binding) {
      if (identifier) {
        binding.declarations.push(identifier)
      }
      return binding
    }
    binding = new Binding(name, kind, this, identifier, node)
    if (kind === 'class' || kind === 'enum') this.absorbInterface(binding)
    this.bindings.push(binding)
    return binding
  }

  absorbInterface (binding) {
    const index = this.typeBindings.findIndex((item) => item.name === binding.name && item.kind === 'interface')
    if (index === -1) return
    const [merged] = this.typeBindings.splice(index, 1)
    binding.declarations.push(...merged.declarations)
  }

  declareType (name, kind, identifier, node) {
    const value = this.getBinding(name)
    const merges = kind === 'interface' && value && (value.kind === 'class' || value.kind === 'enum')
    let binding = merges ? value : this.getTypeBinding(name)
    if (binding) {
      binding.declarations.push(identifier)
      return binding
    }
    binding = new Binding(name, kind, this, identifier, node)
    this.typeBindings.push(binding)
    return binding
  }

  getBinding (name) {
    return this.bindings.find((binding) => binding.name === name)
  }

  getTypeBinding (name) {
    return this.typeBindings.find((binding) => binding.name === name)
  }

  lookup (name) {
    return this.getBinding(name) || (this.parent && this.parent.lookup(name)) || null
  }

  lookupType (name) {
    const own = this.getTypeBinding(name)
    if (own) return own
    const value = this.getBinding(name)
    if (value && KINDS_THAT_ARE_TYPES.has(value.kind)) return value
    return (this.parent && this.parent.lookupType(name)) || null
  }

  lookupNamespace (name) {
    const value = this.getBinding(name)
    if (value && (value.namespace || KINDS_THAT_HOLD_TYPES.has(value.kind))) return value
    return (this.parent && this.parent.lookupNamespace(name)) || null
  }

  resolve (name, space) {
    if (space === 'type') return this.lookupType(name)
    if (space === 'namespace') return this.lookupNamespace(name)
    if (space === 'any') return this.lookup(name) || this.lookupType(name)
    return this.lookup(name)
  }

  getReference (node) {
    const references = this.root._references
    return (references && references.get(node)) || null
  }
}
