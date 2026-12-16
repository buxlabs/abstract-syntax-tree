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

function writeAttributeValue (state, value) {
  const isText = value.type === 'Literal' && typeof value.value === 'string'
  if (isText) state.write(value.raw ?? quoteAttribute(value.value), value)
  else writeNode(state, value)
}

function writeSpread (state, argument) {
  state.write('{...')
  writeNode(state, argument)
  state.write('}')
}

function isTextAsWritten (node) {
  if (node.raw == null) return false
  if (node.raw.includes('&') || node.raw === node.value) return true
  return node.raw.includes('\r') && node.raw.replace(/\r\n?/g, '\n') === node.value
}

function writeSpacedChild (state, child) {
  if (child.type === 'JSXText' && isTextAsWritten(child)) state.write(child.raw)
  else writeNode(state, child)
}

function writeSpacedElement (state, opening, children, closing) {
  writeNode(state, opening)
  for (const child of children) writeSpacedChild(state, child)
  if (closing) writeNode(state, closing)
}

function JSXElement (node, state) {
  if (node.openingElement.spacing !== undefined) {
    writeSpacedElement(state, node.openingElement, node.children, node.closingElement)
    return
  }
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
  if (node.typeArguments) writeNode(state, node.typeArguments)
  writeNodes(state, node.attributes)
}

function JSXClosingElement (node, state) {
  writeNode(state, node.name)
}

function JSXFragment (node, state) {
  if (node.openingFragment?.spacing !== undefined) {
    writeSpacedElement(state, node.openingFragment, node.children, node.closingFragment)
    return
  }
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
  writeAttributeValue(state, node.value)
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
  writeAttributeValue,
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
