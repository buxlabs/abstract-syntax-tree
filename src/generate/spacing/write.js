const { nameOfToken, nameOfChild } = require('../../spacing/names')
const { needsParentheses } = require('../precedence')
const { writeSection, holdsLineEnd } = require('./sections')

const statementsThatNeedSemicolons = [
  'ExpressionStatement',
  'VariableDeclaration',
  'ReturnStatement',
  'ThrowStatement',
  'BreakStatement',
  'ContinueStatement',
  'DebuggerStatement',
  'DoWhileStatement',
  'ImportDeclaration',
  'ExportNamedDeclaration',
  'ExportAllDeclaration',
  'ExportDefaultDeclaration',
  'PropertyDefinition',
  'AccessorProperty',
  'TSAbstractPropertyDefinition',
  'TSAbstractAccessorProperty',
  'TSTypeAliasDeclaration',
  'TSDeclareFunction',
  'TSImportEqualsDeclaration',
  'TSExportAssignment',
  'TSNamespaceExportDeclaration'
]

const keysOfOperands = {
  UnaryExpression: 'argument',
  UpdateExpression: 'argument',
  AwaitExpression: 'argument',
  MemberExpression: 'object',
  CallExpression: 'callee',
  NewExpression: 'callee',
  TaggedTemplateExpression: 'tag',
  ConditionalExpression: 'test'
}

const typesWithMappedStarts = ['FunctionDeclaration', 'FunctionExpression', 'ClassDeclaration', 'ClassExpression', 'ArrowFunctionExpression', 'AwaitExpression', 'DebuggerStatement']

const typesThatStartLikeStatements = ['ObjectExpression', 'FunctionExpression', 'ClassExpression']

function endsWithoutSemicolon (node) {
  if (node == null || node.spacing === undefined) return false
  if ('beforeSemicolon' in node.spacing) return false
  if (node.type === 'ExportNamedDeclaration' && node.declaration) return endsWithoutSemicolon(node.declaration)
  return statementsThatNeedSemicolons.includes(node.type)
}

function isLooser (state, child, node) {
  const precedence = state.expressionsPrecedence
  return precedence[child.type] < precedence[node.type]
}

function needsWrapping (state, child, node, key) {
  if (child.spacing !== undefined) return false
  if (!(state.expressionsPrecedence[child.type] < state.expressionsPrecedence.Literal)) return false
  const { type } = node
  if (type === 'BinaryExpression' || type === 'LogicalExpression') {
    return needsParentheses(state, child, node, key === 'right')
  }
  if (type === 'ExpressionStatement') return typesThatStartLikeStatements.includes(child.type)
  if (type === 'ArrowFunctionExpression') return key === 'body' && child.type === 'ObjectExpression'
  return keysOfOperands[type] === key && isLooser(state, child, node)
}

function writeChild (state, node, key, child) {
  const isWrapped = needsWrapping(state, child, node, key)
  if (isWrapped) state.write('(')
  state.generator[child.type](child, state)
  if (isWrapped) state.write(')')
}

function indentOf (state, depth) {
  return state.indent.repeat(state.indentLevel + depth)
}

function writeSeparated (state, node, part) {
  const items = node[part.list] ?? []
  const entries = node.spacing[part.list] ?? []
  const from = part.from ?? 0
  const to = part.to ?? items.length
  const separator = part.separator ?? ','
  let hasComma = true
  for (let index = from; index < to; index++) {
    const entry = entries[index]
    const item = items[index]
    if (!hasComma) state.write(separator)
    if (entry !== undefined) writeSection(state, entry.before)
    else if (index > 0) state.write(' ')
    else state.tight = true
    if (item !== null) writeChild(state, node, part.list, item)
    const isLast = index === items.length - 1
    const mayEndWithComma = part.trailing && item?.type !== 'RestElement'
    hasComma = false
    if (item === null || (entry !== undefined && 'after' in entry && (!isLast || mayEndWithComma))) {
      writeSection(state, entry?.after)
      state.write(separator)
      hasComma = true
    }
  }
  if (part.continues && to > from && !hasComma) state.write(',')
}

function writeSemicolons (state, sections) {
  for (const section of sections ?? []) {
    writeSection(state, section)
    state.write(';')
  }
}

function writePlaced (state, node, part, index) {
  const items = node[part.list]
  if (part.apart !== undefined) {
    state.write(part.apart)
    return false
  }
  if (endsWithoutSemicolon(items[index - 1])) state.write(';')
  if (index > 0 || node.type !== 'Program') state.write(state.lineEnd + indentOf(state, part.depth))
  return true
}

function writeUnseparated (state, node, part) {
  const items = node[part.list] ?? []
  const entries = node.spacing[part.list] ?? []
  let isPlaced = false
  items.forEach((item, index) => {
    const entry = entries[index]
    if (entry !== undefined) {
      writeSemicolons(state, entry.beforeSemicolons)
      writeSection(state, entry.before)
      writeChild(state, node, part.list, item)
      return
    }
    isPlaced = writePlaced(state, node, part, index) || isPlaced
    state.indentLevel += part.depth
    writeChild(state, node, part.list, item)
    state.indentLevel -= part.depth
  })
  return isPlaced
}

function writeParts (node, state, parts) {
  const { type, spacing } = node
  const present = parts.filter(Boolean)
  const seen = new Set()
  let hasStarted = false
  let closesOnOwnLine = false

  const writeBefore = (name, fallback) => {
    if (!hasStarted) return
    const section = spacing[`before${name}`]
    if (section === undefined && fallback !== undefined) state.write(fallback)
    else writeSection(state, section)
    if (closesOnOwnLine && !holdsLineEnd(section)) state.write(state.lineEnd + indentOf(state, 0))
    closesOnOwnLine = false
  }

  present.forEach((part, index) => {
    if (typeof part === 'string') {
      const next = present[index + 1]
      writeBefore(nameOfToken(type, part, seen, typeof next === 'string' ? next : undefined))
      state.write(part, !hasStarted && typesWithMappedStarts.includes(type) ? node : undefined)
      seen.add(part)
      hasStarted = true
    } else if (part.bare !== undefined) {
      part.bare(state)
    } else if (part.list !== undefined) {
      if (part.separated) writeSeparated(state, node, part)
      else closesOnOwnLine = writeUnseparated(state, node, part) && part.depth === 1
      hasStarted = true
    } else {
      writeBefore(nameOfChild(part.key), part.fallback)
      if (part.write) part.write(state, node[part.key])
      else writeChild(state, node, part.key, node[part.key])
      hasStarted = true
    }
  })
}

module.exports = { writeParts, writeSemicolons, endsWithoutSemicolon }
