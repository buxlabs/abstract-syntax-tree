const children = require('./children')

function name (key, computed) {
  if (key.type === 'PrivateIdentifier') return '#' + key.name
  if (!computed && key.type === 'Identifier') return key.name
  if (key.type === 'Literal' && typeof key.value === 'string') return key.value
  return null
}

function declares (node) {
  if (node.type === 'MethodDefinition') return node.kind !== 'constructor' && !node.static && node.value.body !== null
  if (node.type !== 'PropertyDefinition' || node.static || !node.value) return false
  return node.value.type === 'ArrowFunctionExpression' || node.value.type === 'FunctionExpression'
}

function accessed (body) {
  const names = new Set()

  function add (value) {
    if (value !== null) names.add(value)
  }

  function destructured (pattern) {
    for (const property of pattern.properties) {
      if (property.type === 'Property') add(name(property.key, property.computed))
    }
  }

  function visit (node) {
    if (node.type === 'FunctionExpression' || node.type === 'FunctionDeclaration') return
    if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') return
    if (node.type === 'MemberExpression' && node.object.type === 'ThisExpression') {
      add(name(node.property, node.computed))
    }
    if (node.type === 'VariableDeclarator' && node.init && node.init.type === 'ThisExpression' && node.id.type === 'ObjectPattern') {
      destructured(node.id)
    }
    if (node.type === 'AssignmentExpression' && node.right.type === 'ThisExpression' && node.left.type === 'ObjectPattern') {
      destructured(node.left)
    }
    children(node).forEach(visit)
  }

  children(body).forEach(visit)
  return names
}

function lcom (members) {
  const parents = members.map((_, index) => index)
  const find = (index) => {
    while (parents[index] !== index) index = parents[index] = parents[parents[index]]
    return index
  }
  const join = (a, b) => { parents[find(a)] = find(b) }

  const owners = new Map()
  const used = members.map((member, index) => {
    const own = name(member.key, member.computed)
    if (own !== null) {
      if (owners.has(own)) join(index, owners.get(own))
      else owners.set(own, index)
    }
    return accessed(member.value)
  })

  const fields = new Map()
  used.forEach((names, index) => {
    for (const value of names) {
      if (owners.has(value)) join(index, owners.get(value))
      if (fields.has(value)) join(index, fields.get(value))
      else fields.set(value, index)
    }
  })

  return new Set(members.map((_, index) => find(index))).size
}

module.exports = function cohesion (tree) {
  let worst = 0
  const stack = [tree]
  while (stack.length) {
    const node = stack.pop()
    if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') {
      const members = node.body.body.filter(declares)
      if (members.length) worst = Math.max(worst, lcom(members))
    }
    stack.push(...children(node))
  }
  return worst
}
