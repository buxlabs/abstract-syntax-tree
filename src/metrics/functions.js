const children = require('./children')
const cognitive = require('./cognitive')
const cyclomatic = require('./cyclomatic')
const depth = require('./depth')

const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])

const ASSERTIONS = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSTypeAssertion'])

function keyName (key, computed) {
  if (key.type === 'PrivateIdentifier') return '#' + key.name
  if (!computed && key.type === 'Identifier') return key.name
  if (key.type === 'Literal' && typeof key.value === 'string') return key.value
  return null
}

function targetName (target) {
  if (target.type === 'Identifier') return target.name
  if (target.type === 'MemberExpression') return keyName(target.property, target.computed)
  return null
}

function propertyName (node) {
  const key = keyName(node.key, node.computed)
  if (key !== null && (node.kind === 'get' || node.kind === 'set')) return `${node.kind} ${key}`
  return key
}

function functionName (node, parent) {
  if (node.id) return node.id.name
  if (!parent) return null
  switch (parent.type) {
    case 'VariableDeclarator': return targetName(parent.id)
    case 'AssignmentExpression':
    case 'AssignmentPattern': return targetName(parent.left)
    case 'Property':
    case 'MethodDefinition':
    case 'PropertyDefinition': return propertyName(parent)
    case 'ExportDefaultDeclaration': return 'default'
    default: return null
  }
}

module.exports = function functions (tree) {
  const found = []
  const boundaries = new Set()

  function collect (node, parent) {
    if (FUNCTIONS.has(node.type)) {
      found.push({ node, name: functionName(node, parent) })
      boundaries.add(node)
    }
    if (node.type === 'StaticBlock') boundaries.add(node)
    if (node.type === 'PropertyDefinition' && node.value) boundaries.add(node.value)
    const holder = ASSERTIONS.has(node.type) ? parent : node
    for (const child of children(node)) collect(child, holder)
  }

  collect(tree, null)

  return found.map(({ node, name }) => {
    const skip = (child) => child !== node && boundaries.has(child)
    return {
      name,
      line: node.loc ? node.loc.start.line : null,
      complexity: {
        cognitive: cognitive(node, skip),
        cyclomatic: cyclomatic(node, skip)
      },
      depth: depth(node, skip)
    }
  })
}
