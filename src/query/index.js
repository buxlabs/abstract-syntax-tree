const parseSelector = require('./parseSelector')
const createMatcher = require('./createMatcher')
const visit = require('./visit')
const endsInSubject = require('./endsInSubject')

const SIBLING_TYPES = new Set(['sibling', 'adjacent'])
const SIDES = { left: 'followed', right: 'preceded' }

function narrow (selector, key, enclosing) {
  if (SIBLING_TYPES.has(selector.type) && SIDES[key] && endsInSubject(selector.left)) {
    return { type: SIDES[key], relation: selector }
  }
  return key === 'left' ? selector.left : enclosing
}

function findSubjects (selector, enclosing = selector) {
  if (selector === null || typeof selector !== 'object') return []
  const own = selector.subject ? [enclosing] : []
  const nested = Object.entries(selector).flatMap(([key, value]) =>
    findSubjects(value, narrow(selector, key, enclosing))
  )
  return own.concat(nested)
}

module.exports = function query (tree, input) {
  const selector = parseSelector(input)
  if (!selector) return []
  const matches = createMatcher(selector)
  const subjects = findSubjects(selector).map(createMatcher)
  const results = []

  visit(tree, (node, ancestors) => {
    if (!matches(node, ancestors)) return
    if (subjects.length === 0) {
      results.push(node)
      return
    }
    for (const isSubject of subjects) {
      if (isSubject(node, ancestors)) results.push(node)
      ancestors.forEach((ancestor, index) => {
        if (isSubject(ancestor, ancestors.slice(index + 1))) results.push(ancestor)
      })
    }
  })

  return results
}
