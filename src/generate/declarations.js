const { isLooser } = require('./precedence')
const typescript = require('./typescript')
const {
  writeNode,
  writeList,
  writeSequence,
  writeWrapped,
  writeInitializer,
  writeKey
} = require('./write')

function VariableDeclarator (node, state) {
  if (node.definite) {
    writeNode(state, { ...node.id, typeAnnotation: undefined })
    typescript.writeBinding(state, { typeAnnotation: node.id.typeAnnotation }, true)
  } else {
    writeNode(state, node.id)
  }
  writeInitializer(state, node.init)
}

function writeDeclarations (state, node) {
  typescript.writeDeclare(state, node)
  state.write(`${node.kind} `)
  writeList(state, node.declarations, (state, declaration) => state.generator.VariableDeclarator(declaration, state))
}

function VariableDeclaration (node, state) {
  writeDeclarations(state, node)
  state.write(';')
}

function writeParametersAndBody (state, node) {
  typescript.writeSignature(state, node)
  if (node.body === null) return state.write(';')
  state.write(' ')
  writeNode(state, node.body)
}

function FunctionDeclaration (node, state) {
  typescript.writeDeclare(state, node)
  const prefix = node.async ? 'async ' : ''
  const keyword = node.generator ? 'function* ' : 'function '
  state.write(prefix + keyword + (node.id ? node.id.name : ''), node)
  writeParametersAndBody(state, node)
}

function isPath (node) {
  if (node.type === 'Identifier') return true
  return node.type === 'MemberExpression' && !node.computed && !node.optional && isPath(node.object)
}

function isBareDecorator (expression) {
  if (expression.type === 'ParenthesizedExpression') return true
  if (expression.type === 'TSInstantiationExpression') return isPath(expression.expression)
  if (expression.type !== 'CallExpression') return isPath(expression)
  return !expression.optional && isPath(expression.callee)
}

function Decorator (node, state) {
  state.write('@')
  writeWrapped(state, node.expression, !isBareDecorator(node.expression))
}

function writeDecorators (state, node) {
  for (const decorator of node.decorators ?? []) {
    writeNode(state, decorator)
    state.write(' ')
  }
}

function ClassDeclaration (node, state) {
  writeDecorators(state, node)
  typescript.writeDeclare(state, node)
  if (node.abstract) state.write('abstract ')
  if (node.typeParameters) {
    state.write(node.id ? `class ${node.id.name}` : 'class', node)
    writeNode(state, node.typeParameters)
    state.write(' ')
  } else {
    state.write(node.id ? `class ${node.id.name} ` : 'class ', node)
  }
  const { superClass } = node
  if (superClass) {
    state.write('extends ')
    const isWrapped = superClass.type !== 'ClassExpression' && isLooser(state, superClass, 'ClassExpression')
    writeWrapped(state, superClass, isWrapped)
    typescript.writeOptional(state, node.superTypeArguments)
    state.write(' ')
  }
  if (node.implements?.length > 0) {
    state.write('implements ')
    writeList(state, node.implements)
    state.write(' ')
  }
  state.generator.ClassBody(node.body, state)
}

function ClassExpression (node, state) {
  state.generator.ClassDeclaration(node, state)
}

function isAccessor (node) {
  return node.kind === 'get' || node.kind === 'set'
}

function writeModifiers (state, node) {
  writeDecorators(state, node)
  typescript.writeModifiers(state, node)
}

function MethodDefinition (node, state) {
  writeModifiers(state, node)
  if (isAccessor(node)) state.write(`${node.kind} `)
  if (node.value.async) state.write('async ')
  if (node.value.generator) state.write('*')
  writeKey(state, node)
  if (node.optional === true) state.write('?')
  writeParametersAndBody(state, node.value)
}

function Property (node, state) {
  if (node.method || node.kind !== 'init') {
    state.generator.MethodDefinition(node, state)
    return
  }
  if (!node.shorthand) {
    writeKey(state, node)
    state.write(': ')
  }
  writeNode(state, node.value)
}

function writeField (state, node) {
  writeKey(state, node)
  typescript.writeBinding(state, node, node.definite)
  writeInitializer(state, node.value)
}

function PropertyDefinition (node, state) {
  writeModifiers(state, node)
  writeField(state, node)
  if (node.value != null || !node.key.type.startsWith('F')) state.write(';')
}

function AccessorProperty (node, state) {
  writeModifiers(state, node)
  state.write('accessor ')
  writeField(state, node)
  state.write(';')
}

module.exports = {
  VariableDeclaration,
  VariableDeclarator,
  FunctionDeclaration,
  FunctionExpression: FunctionDeclaration,
  ClassDeclaration,
  ClassExpression,
  Decorator,
  MethodDefinition,
  Property,
  PropertyDefinition,
  AccessorProperty,
  writeDeclarations
}
