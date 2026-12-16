const KINDS_IN_BOTH_SPACES = new Set(['class', 'enum', 'namespace', 'import'])

function spacesOf (binding) {
  if (binding.scope.typeBindings.includes(binding)) return { value: false, type: true }
  return { value: true, type: binding.namespace === true || KINDS_IN_BOTH_SPACES.has(binding.kind) }
}

function spacesOfReference (reference) {
  if (reference.space === 'any') return { value: true, type: true }
  if (reference.space === 'value') return { value: true, type: false }
  return { value: false, type: true }
}

function declared (scope, name, spaces) {
  const value = scope.getBinding(name)
  if (value) {
    const taken = spacesOf(value)
    if ((spaces.value && taken.value) || (spaces.type && taken.type)) return value
  }
  return spaces.type ? scope.getTypeBinding(name) : undefined
}

function overlap (left, right) {
  return (left.value && right.value) || (left.type && right.type)
}

function subtree (scope, result = []) {
  result.push(scope)
  for (const child of scope.children) {
    subtree(child, result)
  }
  return result
}

function contains (ancestor, scope) {
  let current = scope
  while (current) {
    if (current === ancestor) return true
    current = current.parent
  }
  return false
}

function targets (root, binding) {
  const result = [binding]
  if (!binding.identifier) return result
  for (const scope of subtree(root)) {
    for (const item of [...scope.bindings, ...scope.typeBindings]) {
      if (item !== binding && item.identifier === binding.identifier) {
        result.push(item)
      }
    }
  }
  return result
}

function verify (binding, to) {
  if (binding.property) {
    throw new Error(
      `Cannot rename "${binding.name}" to "${to}": "${binding.name}" is a parameter property, so the name is also the name of a class member`
    )
  }

  const spaces = spacesOf(binding)
  const existing = declared(binding.scope, to, spaces)
  if (existing && existing !== binding) {
    throw new Error(
      `Cannot rename "${binding.name}" to "${to}": "${to}" is already declared in the same scope`
    )
  }

  for (const reference of binding.references) {
    let current = reference.scope
    while (current && current !== binding.scope) {
      if (declared(current, to, spacesOfReference(reference))) {
        throw new Error(
          `Cannot rename "${binding.name}" to "${to}": a reference to "${binding.name}" would be captured by "${to}" declared in an inner scope`
        )
      }
      current = current.parent
    }
  }

  for (const scope of subtree(binding.scope)) {
    for (const reference of scope.references) {
      if (reference.name !== to || !overlap(spaces, spacesOfReference(reference))) continue
      if (!reference.binding || !contains(binding.scope, reference.binding.scope)) {
        throw new Error(
          `Cannot rename "${binding.name}" to "${to}": an existing reference to "${to}" would be shadowed by the renamed binding`
        )
      }
    }
  }
}

function apply (binding, to) {
  binding.name = to
  for (const identifier of binding.declarations) {
    identifier.name = to
  }
  for (const reference of binding.references) {
    reference.identifier.name = to
  }
  return binding
}

module.exports = { targets, verify, apply }
