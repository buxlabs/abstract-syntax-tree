const { describe } = require('./describe')
const { createPositioner, createCleaner } = require('./positions')
const { readSpacing } = require('./readSpacing')

const typesWithoutSpacing = new Set([
  'Identifier',
  'PrivateIdentifier',
  'Literal',
  'ThisExpression',
  'Super',
  'EmptyStatement',
  'TemplateElement',
  'ChainExpression',
  'ImportDefaultSpecifier',
  'JSXElement',
  'JSXFragment',
  'JSXIdentifier',
  'JSXText',
  'JSXEmptyExpression'
])

function hasTypeSyntax (node) {
  return node.type === 'Identifier' && (node.typeAnnotation !== undefined || node.optional === true || node.decorators !== undefined)
}

function isNode (value) {
  return value !== null && typeof value === 'object' && typeof value.type === 'string'
}

function importedFirst (left, right) {
  if (left.key === 'imported') return -1
  if (right.key === 'imported') return 1
  return 0
}

function bySourceOrder (left, right) {
  if (left.start !== right.start) return left.start - right.start
  if (left.end !== right.end) return right.end - left.end
  return importedFirst(left, right)
}

function childrenOf (node) {
  const children = []
  for (const key of Object.keys(node)) {
    const value = node[key]
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        if (isNode(item)) children.push({ key, index, node: item, start: item.start, end: item.end })
      })
    } else if (isNode(value)) {
      children.push({ key, node: value, start: value.start, end: value.end })
    }
  }
  return children.sort(bySourceOrder)
}

function createTokenFinder (tokens) {
  return function firstTokenFrom (offset) {
    let low = 0
    let high = tokens.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (tokens[middle].start < offset) low = middle + 1
      else high = middle
    }
    return low
  }
}

function attachRawText (node, source) {
  const text = source.slice(node.start, node.end)
  if (node.type === 'Identifier' && text !== node.name && !hasTypeSyntax(node)) node.raw = text
  if (node.type === 'PrivateIdentifier' && text !== `#${node.name}`) node.raw = text
  if ((node.type === 'TemplateElement' || node.type === 'JSXText') && text.includes('\r')) node.raw = text
}

function attachSpacing (tree, source, tokens, options) {
  const firstTokenFrom = createTokenFinder(tokens)
  const position = createPositioner(source, options)
  const clean = createCleaner(options)

  function holdsTokens (child) {
    const token = tokens[firstTokenFrom(child.start)]
    return token !== undefined && token.start < child.end
  }

  function partsOf (node, children) {
    const parts = []
    let offset = node.start
    let tokenIndex = firstTokenFrom(offset)
    let childIndex = 0
    for (;;) {
      while (childIndex < children.length && (children[childIndex].start < offset || !holdsTokens(children[childIndex]))) childIndex++
      const child = children[childIndex]
      const token = tokens[tokenIndex]
      const hasToken = token !== undefined && token.start < node.end
      if (child !== undefined && (!hasToken || child.start <= token.start)) {
        parts.push(child)
        offset = child.end
        tokenIndex = firstTokenFrom(offset)
        childIndex++
      } else if (hasToken) {
        parts.push({ text: source.slice(token.start, token.end), start: token.start, end: token.end })
        offset = token.end
        tokenIndex++
      } else {
        return parts
      }
    }
  }

  function visit (node) {
    const children = childrenOf(node)
    if (!typesWithoutSpacing.has(node.type) || hasTypeSyntax(node)) {
      const parts = partsOf(node, children)
      const sectionBefore = (index) => {
        const start = index === 0 ? node.start : parts[index - 1].end
        const end = index === parts.length ? node.end : parts[index].start
        return index === 0 && node.type !== 'Program' ? [] : readSpacing(source, start, end, position)
      }
      node.spacing = describe(node, parts, sectionBefore)
      if (node.type === 'Program') node.spacing.end = sectionBefore(parts.length)
    }
    attachRawText(node, source)
    for (const child of children) visit(child.node)
    clean(node)
  }

  visit(tree)
  return tree
}

module.exports = { attachSpacing }
