const { listsAlwaysNamed, isSeparated, nameOfToken, nameOfChild, separatorOf } = require('../../spacing/names')

const listsNamedByTokens = {
  NewExpression: { '(': 'arguments' },
  ImportDeclaration: { '{': 'specifiers', with: 'attributes' },
  ExportNamedDeclaration: { '{': 'specifiers', with: 'attributes' },
  ExportAllDeclaration: { with: 'attributes' }
}

function isArray (type) {
  return type === 'ArrayExpression' || type === 'ArrayPattern'
}

function describe (node, parts, sectionBefore) {
  const { type } = node
  const spacing = {}
  const seen = new Set()
  let semicolons = []
  let open = null
  let embedded = null

  const listOf = (key) => (spacing[key] ??= [])
  if (listsAlwaysNamed[type]) listOf(listsAlwaysNamed[type])

  function addItem (part, index) {
    const entry = { before: sectionBefore(index) }
    if (semicolons.length > 0) {
      entry.beforeSemicolons = semicolons
      semicolons = []
    }
    listOf(part.key).push(entry)
    open = isSeparated(type, part.key) ? entry : null
    embedded = type === 'TemplateLiteral' || (type === 'TSTemplateLiteralType' && part.key === 'types') ? entry : null
  }

  function addToken (part, index) {
    const { text } = part
    const named = listsNamedByTokens[type]?.[text]
    if (named !== undefined && !(seen.has('with') && text === '{')) listOf(named)
    if (embedded !== null) {
      embedded.after = sectionBefore(index)
      embedded = null
    } else if (text === separatorOf(type) && open !== null) {
      open.after = sectionBefore(index)
    } else if (text === ',' && isArray(type)) {
      spacing.elements.push({ before: sectionBefore(index), after: [] })
    } else if (text === ';' && type === 'ClassBody') {
      semicolons.push(sectionBefore(index))
    } else if (index === 0 && text === separatorOf(type)) {
      spacing.beforeOperator = []
    } else if (index > 0 && type !== 'TemplateLiteral' && type !== 'TSTemplateLiteralType') {
      if (text === '}' && semicolons.length > 0) spacing.beforeSemicolons = semicolons
      const next = parts[index + 1]?.text
      spacing[`before${nameOfToken(type, text, seen, next)}`] = sectionBefore(index)
    }
    open = null
    seen.add(text)
  }

  parts.forEach((part, index) => {
    if (part.text !== undefined) {
      addToken(part, index)
    } else if (part.index !== undefined) {
      addItem(part, index)
    } else {
      if (index > 0) spacing[`before${nameOfChild(part.key)}`] = sectionBefore(index)
      open = null
    }
  })

  return spacing
}

module.exports = { describe }
