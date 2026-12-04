const { needsParentheses } = require('./precedence')

function writeNode (state, node) {
  state.generator[node.type](node, state)
}

function writeNodes (state, nodes) {
  for (const node of nodes) writeNode(state, node)
}

function writeList (state, items, writeItem = writeNode) {
  for (let index = 0; index < items.length; index++) {
    if (index > 0) state.write(', ')
    writeItem(state, items[index])
  }
}

function writeSequence (state, nodes) {
  state.write('(')
  if (nodes != null) writeList(state, nodes)
  state.write(')')
}

function writeWrapped (state, node, isWrapped) {
  if (isWrapped) state.write('(')
  writeNode(state, node)
  if (isWrapped) state.write(')')
}

function writeOperand (state, node, parent, isRightHand) {
  writeWrapped(state, node, needsParentheses(state, node, parent, isRightHand))
}

function writeInitializer (state, value) {
  if (value == null) return
  state.write(' = ')
  writeNode(state, value)
}

function assignsToObjectPattern (node) {
  return node.type === 'AssignmentExpression' && node.left.type === 'ObjectPattern'
}

function writeKey (state, node) {
  if (node.computed) state.write('[')
  writeNode(state, node.key)
  if (node.computed) state.write(']')
}

module.exports = {
  writeNode,
  writeNodes,
  writeList,
  writeSequence,
  writeWrapped,
  writeOperand,
  writeInitializer,
  writeKey,
  assignsToObjectPattern
}
