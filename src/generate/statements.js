const { NEEDS_PARENTHESES } = require('./precedence')
const { writeNode, writeWrapped, assignsToObjectPattern } = require('./write')
const { writeComments, writeLines } = require('./comments')
const { writeDeclarations } = require('./declarations')

function Program (node, state) {
  const indent = state.indent.repeat(state.indentLevel)
  writeComments(state, node.comments, indent)
  writeLines(state, node.body, indent)
  writeComments(state, node.trailingComments, indent)
}

function BlockStatement (node, state) {
  const indent = state.indent.repeat(state.indentLevel++)
  const inner = indent + state.indent
  state.write('{')
  if (node.body?.length > 0) {
    state.write(state.lineEnd)
    writeComments(state, node.comments, inner)
    writeLines(state, node.body, inner)
    state.write(indent)
  } else if (state.writeComments && node.comments != null) {
    state.write(state.lineEnd)
    writeComments(state, node.comments, inner)
    state.write(indent)
  }
  writeComments(state, node.trailingComments, inner)
  state.write('}')
  state.indentLevel--
}

function StaticBlock (node, state) {
  state.write('static ')
  state.generator.BlockStatement(node, state)
}

function EmptyStatement (node, state) {
  state.write(';')
}

function startsLikeABlock (state, expression) {
  if (state.expressionsPrecedence[expression.type] === NEEDS_PARENTHESES) return true
  return assignsToObjectPattern(expression)
}

function ExpressionStatement (node, state) {
  writeWrapped(state, node.expression, startsLikeABlock(state, node.expression))
  state.write(';')
}

function IfStatement (node, state) {
  state.write('if (')
  writeNode(state, node.test)
  state.write(') ')
  writeNode(state, node.consequent)
  if (node.alternate == null) return
  state.write(' else ')
  writeNode(state, node.alternate)
}

function LabeledStatement (node, state) {
  writeNode(state, node.label)
  state.write(': ')
  writeNode(state, node.body)
}

function writeJump (state, keyword, label) {
  state.write(keyword)
  if (label != null) {
    state.write(' ')
    writeNode(state, label)
  }
  state.write(';')
}

function BreakStatement (node, state) {
  writeJump(state, 'break', node.label)
}

function ContinueStatement (node, state) {
  writeJump(state, 'continue', node.label)
}

function ReturnStatement (node, state) {
  writeJump(state, 'return', node.argument)
}

function ThrowStatement (node, state) {
  writeJump(state, 'throw', node.argument)
}

function writeHeaded (state, keyword, head, body) {
  state.write(`${keyword} (`)
  writeNode(state, head)
  state.write(') ')
  writeNode(state, body)
}

function WithStatement (node, state) {
  writeHeaded(state, 'with', node.object, node.body)
}

function WhileStatement (node, state) {
  writeHeaded(state, 'while', node.test, node.body)
}

function DoWhileStatement (node, state) {
  state.write('do ')
  writeNode(state, node.body)
  state.write(' while (')
  writeNode(state, node.test)
  state.write(');')
}

function writeCase (state, node, indent) {
  writeComments(state, node.comments, indent)
  if (node.test) {
    state.write(`${indent}case `)
    writeNode(state, node.test)
    state.write(`:${state.lineEnd}`)
  } else {
    state.write(`${indent}default:${state.lineEnd}`)
  }
  writeLines(state, node.consequent, indent + state.indent)
}

function SwitchStatement (node, state) {
  const indent = state.indent.repeat(state.indentLevel)
  state.indentLevel += 2
  state.write('switch (')
  writeNode(state, node.discriminant)
  state.write(`) {${state.lineEnd}`)
  for (const switchCase of node.cases) writeCase(state, switchCase, indent + state.indent)
  state.indentLevel -= 2
  state.write(`${indent}}`)
}

function writeHandler (state, handler) {
  if (handler.param == null) {
    state.write(' catch ')
  } else {
    state.write(' catch (')
    writeNode(state, handler.param)
    state.write(') ')
  }
  writeNode(state, handler.body)
}

function TryStatement (node, state) {
  state.write('try ')
  writeNode(state, node.block)
  if (node.handler) writeHandler(state, node.handler)
  if (!node.finalizer) return
  state.write(' finally ')
  writeNode(state, node.finalizer)
}

function writeLoopTarget (state, node) {
  if (node.type === 'VariableDeclaration') writeDeclarations(state, node)
  else writeNode(state, node)
}

function ForStatement (node, state) {
  state.write('for (')
  if (node.init != null) writeLoopTarget(state, node.init)
  state.write('; ')
  if (node.test) writeNode(state, node.test)
  state.write('; ')
  if (node.update) writeNode(state, node.update)
  state.write(') ')
  writeNode(state, node.body)
}

function ForInStatement (node, state) {
  state.write(node.await ? 'for await (' : 'for (')
  writeLoopTarget(state, node.left)
  state.write(node.type === 'ForInStatement' ? ' in ' : ' of ')
  writeNode(state, node.right)
  state.write(') ')
  writeNode(state, node.body)
}

function DebuggerStatement (node, state) {
  state.write('debugger;', node)
}

module.exports = {
  Program,
  BlockStatement,
  ClassBody: BlockStatement,
  StaticBlock,
  EmptyStatement,
  ExpressionStatement,
  IfStatement,
  LabeledStatement,
  BreakStatement,
  ContinueStatement,
  WithStatement,
  SwitchStatement,
  ReturnStatement,
  ThrowStatement,
  TryStatement,
  WhileStatement,
  DoWhileStatement,
  ForStatement,
  ForInStatement,
  ForOfStatement: ForInStatement,
  DebuggerStatement
}
