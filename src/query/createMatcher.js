const visit = require('./visit')
const visitorKeys = require('../traverse/visitorKeys')
const endsInSubject = require('./endsInSubject')

const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])

const DECLARATIONS_OF_SIGNATURES = new Set([
  'TSCallSignatureDeclaration',
  'TSConstructSignatureDeclaration',
  'TSTypeParameterDeclaration'
])

function isExpression (node, ancestors) {
  if (node.type === 'Identifier') {
    return ancestors.length === 0 || ancestors[0].type !== 'MetaProperty'
  }
  if (node.type === 'TSTypeLiteral') return false
  return node.type.endsWith('Expression') || node.type.endsWith('Literal') || node.type === 'MetaProperty'
}

function isDeclaration (node) {
  if (node.type === 'TSDeclareFunction') return true
  return node.type.endsWith('Declaration') && !DECLARATIONS_OF_SIGNATURES.has(node.type)
}

const CLASSES = new Map([
  ['statement', (node) => node.type.endsWith('Statement') || isDeclaration(node)],
  ['declaration', isDeclaration],
  ['expression', isExpression],
  ['pattern', (node, ancestors) => node.type.endsWith('Pattern') || isExpression(node, ancestors)],
  ['function', (node) => FUNCTIONS.has(node.type)]
])

const COMPARISONS = {
  '<': (actual, expected) => actual < expected,
  '<=': (actual, expected) => actual <= expected,
  '>': (actual, expected) => actual > expected,
  '>=': (actual, expected) => actual >= expected
}

const EQUALITIES = {
  regexp: (actual, expected) => expected.test(actual),
  literal: (actual, expected) => `${actual}` === `${expected}`,
  type: (actual, expected) => typeof actual === expected
}

function read (node, path) {
  let value = node
  for (const key of path) {
    if (value == null) return value
    value = value[key]
  }
  return value
}

function isHeldAt (node, holder, path) {
  if (path.length === 0) return node === holder
  if (holder == null) return false
  const value = holder[path[0]]
  const rest = path.slice(1)
  if (Array.isArray(value)) return value.some((item) => isHeldAt(node, item, rest))
  return isHeldAt(node, value, rest)
}

function listsOf (node) {
  const keys = visitorKeys[node.type] || Object.keys(node).filter((key) => key !== 'type')
  return keys.map((key) => node[key]).filter(Array.isArray)
}

function isNode (value) {
  return value !== null && typeof value === 'object' && typeof value.type === 'string'
}

const before = (list, index) => list.slice(0, index)
const after = (list, index) => list.slice(index + 1)
const justBefore = (list, index) => before(list, index).slice(-1)
const justAfter = (list, index) => after(list, index).slice(0, 1)

const NEIGHBOURS = {
  sibling: { before, after },
  adjacent: { before: justBefore, after: justAfter }
}

function hasNeighbour (node, ancestors, matches, pick) {
  const [parent] = ancestors
  if (!parent) return false
  return listsOf(parent).some((list) => {
    const index = list.indexOf(node)
    return index >= 0 && pick(list, index).some((other) => isNode(other) && matches(other, ancestors))
  })
}

function attributeMatcher ({ name, operator, value }) {
  const path = name.split('.')
  if (!operator) return (node) => read(node, path) != null
  if (COMPARISONS[operator]) {
    return (node) => COMPARISONS[operator](read(node, path), value.value)
  }
  const equals = (actual) => EQUALITIES[value.type](actual, value.value)
  if (operator === '!=') return (node) => !equals(read(node, path))
  if (value.type !== 'regexp') return (node) => equals(read(node, path))
  return (node) => typeof read(node, path) === 'string' && equals(read(node, path))
}

function besideMatcher (selector, neighbour, pick) {
  const matches = createMatcher(selector)
  const matchesNeighbour = createMatcher(neighbour)
  return (node, ancestors) =>
    matches(node, ancestors) && hasNeighbour(node, ancestors, matchesNeighbour, pick)
}

function siblingMatcher (relation) {
  const preceded = MATCHERS.preceded({ relation })
  if (!endsInSubject(relation.left)) return preceded
  const followed = MATCHERS.followed({ relation })
  return (node, ancestors) => preceded(node, ancestors) || followed(node, ancestors)
}

const MATCHERS = {
  wildcard: () => () => true,

  root: () => (node, ancestors) => ancestors.length === 0,

  identifier ({ value }) {
    const type = value.toLowerCase()
    return (node) => node.type.toLowerCase() === type
  },

  field ({ name }) {
    const path = name.split('.')
    return (node, ancestors) => isHeldAt(node, ancestors[path.length - 1], path)
  },

  attribute: attributeMatcher,

  compound ({ selectors }) {
    const matchers = selectors.map(createMatcher)
    return (node, ancestors) => matchers.every((matches) => matches(node, ancestors))
  },

  matches ({ selectors }) {
    const matchers = selectors.map(createMatcher)
    return (node, ancestors) => matchers.some((matches) => matches(node, ancestors))
  },

  not (selector) {
    const matches = MATCHERS.matches(selector)
    return (node, ancestors) => !matches(node, ancestors)
  },

  has (selector) {
    const matches = MATCHERS.matches(selector)
    return (node) => {
      let found = false
      visit(node, (descendant, ancestors) => {
        found = matches(descendant, ancestors)
        return !found
      })
      return found
    }
  },

  child (selector) {
    const left = createMatcher(selector.left)
    const right = createMatcher(selector.right)
    return (node, ancestors) =>
      ancestors.length > 0 && right(node, ancestors) && left(ancestors[0], ancestors.slice(1))
  },

  descendant (selector) {
    const left = createMatcher(selector.left)
    const right = createMatcher(selector.right)
    return (node, ancestors) =>
      right(node, ancestors) &&
      ancestors.some((ancestor, index) => left(ancestor, ancestors.slice(index + 1)))
  },

  preceded: ({ relation }) => besideMatcher(relation.right, relation.left, NEIGHBOURS[relation.type].before),

  followed: ({ relation }) => besideMatcher(relation.left, relation.right, NEIGHBOURS[relation.type].after),

  sibling: siblingMatcher,

  adjacent: siblingMatcher,

  nthChild ({ index }) {
    return (node, ancestors) => {
      const [parent] = ancestors
      if (!parent || index === 0) return false
      return listsOf(parent).some((list) => list[index > 0 ? index - 1 : list.length + index] === node)
    }
  },

  class ({ name }) {
    const matches = CLASSES.get(name.toLowerCase())
    return (node, ancestors) => {
      if (!matches) throw new Error(`Unknown class name: ${name}`)
      return matches(node, ancestors)
    }
  }
}

function createMatcher (selector) {
  return MATCHERS[selector.type](selector)
}

module.exports = createMatcher
