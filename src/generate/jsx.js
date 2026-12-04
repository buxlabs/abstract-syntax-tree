const { writeNode, writeNodes } = require('./write')

const TEXT_ENTITIES = { '<': '&lt;', '>': '&gt;', '{': '&#123;', '}': '&#125;' }

function escapeAmpersands (text) {
  return text.replace(/&(?=#?\w+;)/g, '&amp;')
}

function escapeText (text) {
  return escapeAmpersands(text).replace(/[<>{}]/g, (character) => TEXT_ENTITIES[character])
}

function quoteAttribute (text) {
  const escaped = escapeAmpersands(text)
  if (!escaped.includes('"')) return `"${escaped}"`
  return `'${escaped.replace(/'/g, '&#39;')}'`
}

function isTextWithoutRaw (node) {
  return node.type === 'Literal' && typeof node.value === 'string' && node.raw == null
}

function writeSpread (state, argument) {
  state.write('{...')
  writeNode(state, argument)
  state.write('}')
}

function JSXElement (node, state) {
  state.write('<')
  writeNode(state, node.openingElement)
  if (!node.closingElement) {
    state.write(' />')
    return
  }
  state.write('>')
  writeNodes(state, node.children)
  state.write('</')
  writeNode(state, node.closingElement)
  state.write('>')
}

function JSXOpeningElement (node, state) {
  writeNode(state, node.name)
  writeNodes(state, node.attributes)
}

function JSXClosingElement (node, state) {
  writeNode(state, node.name)
}

function JSXFragment (node, state) {
  state.write('<>')
  writeNodes(state, node.children)
  state.write('</>')
}

function JSXIdentifier (node, state) {
  state.write(node.name)
}

function JSXText (node, state) {
  state.write(escapeText(node.value))
}

function JSXMemberExpression (node, state) {
  writeNode(state, node.object)
  state.write('.')
  writeNode(state, node.property)
}

function JSXNamespacedName (node, state) {
  writeNode(state, node.namespace)
  state.write(':')
  writeNode(state, node.name)
}

function JSXAttribute (node, state) {
  state.write(' ')
  writeNode(state, node.name)
  if (!node.value) return
  state.write('=')
  if (isTextWithoutRaw(node.value)) state.write(quoteAttribute(node.value.value), node.value)
  else writeNode(state, node.value)
}

function JSXSpreadAttribute (node, state) {
  state.write(' ')
  writeSpread(state, node.argument)
}

function JSXSpreadChild (node, state) {
  writeSpread(state, node.expression)
}

function JSXExpressionContainer (node, state) {
  state.write('{')
  writeNode(state, node.expression)
  state.write('}')
}

function JSXEmptyExpression () {}

module.exports = {
  JSXElement,
  JSXOpeningElement,
  JSXClosingElement,
  JSXFragment,
  JSXIdentifier,
  JSXText,
  JSXMemberExpression,
  JSXNamespacedName,
  JSXAttribute,
  JSXSpreadAttribute,
  JSXSpreadChild,
  JSXExpressionContainer,
  JSXEmptyExpression
}
