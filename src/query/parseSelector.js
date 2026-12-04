const NAME = '[^ [\\],():#!=><~+.]+'

const PATTERNS = {
  spaces: / */y,
  comma: /,/y,
  symbol: /[>~+]/y,
  subject: /!/y,
  wildcard: /\*/y,
  identifier: new RegExp(`#?(${NAME})`, 'y'),
  path: new RegExp(`${NAME}(?:\\.${NAME})*`, 'y'),
  word: new RegExp(NAME, 'y'),
  attributeStart: /\[ */y,
  attributeEnd: / *\]/y,
  equality: / *(!?=) */y,
  comparison: / *([><!]?=|[><]) */y,
  type: /type\( *([^ )]+) *\)/y,
  regexp: /\/((?:\[(?:[^\]\\]|\\[^])*\]|\\[^]|[^/\\[])+)\/([imsu]*)/y,
  string: /"((?:[^\\"]|\\[^])*)"|'((?:[^\\']|\\[^])*)'/y,
  number: /(?:[0-9]*\.)?[0-9]+/y,
  field: /\./y,
  not: /:not\( */y,
  matches: /:(?:matches|is)\( */y,
  has: /:has\( */y,
  firstChild: /:first-child/y,
  lastChild: /:last-child/y,
  nthChild: /:nth-child\( *([0-9]+) *\)/y,
  nthLastChild: /:nth-last-child\( *([0-9]+) *\)/y,
  closing: / *\)/y,
  className: new RegExp(`:(${NAME})`, 'y')
}

const COMBINATORS = { '>': 'child', '~': 'sibling', '+': 'adjacent' }

const ESCAPES = { b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v' }

function unescape (text) {
  return text.replace(/\\(.)/g, (sequence, character) =>
    Object.hasOwn(ESCAPES, character) ? ESCAPES[character] : character
  )
}

module.exports = function parseSelector (input) {
  let position = 0

  function take (pattern) {
    pattern.lastIndex = position
    const match = pattern.exec(input)
    if (match) position = pattern.lastIndex
    return match
  }

  function attempt (read) {
    const start = position
    const result = read()
    if (!result) position = start
    return result
  }

  function list (read) {
    const first = read()
    if (!first) return null
    const items = [first]
    const readNext = () => {
      take(PATTERNS.spaces)
      if (!take(PATTERNS.comma)) return null
      take(PATTERNS.spaces)
      return read()
    }
    let next = attempt(readNext)
    while (next) {
      items.push(next)
      next = attempt(readNext)
    }
    return items
  }

  function combinator () {
    const spaced = take(PATTERNS.spaces)[0].length > 0
    const symbol = take(PATTERNS.symbol)
    if (!symbol) return spaced ? 'descendant' : null
    take(PATTERNS.spaces)
    return COMBINATORS[symbol[0]]
  }

  function selector () {
    let result = sequence()
    if (!result) return null
    const readNext = () => {
      const type = combinator()
      const right = type && sequence()
      return right ? { type, left: result, right } : null
    }
    let next = attempt(readNext)
    while (next) {
      result = next
      next = attempt(readNext)
    }
    return result
  }

  function relativeSelector () {
    return attempt(() => {
      const type = attempt(combinator)
      const right = selector()
      if (!type || !right) return right
      return { type, left: { type: 'root' }, right }
    })
  }

  function sequence () {
    return attempt(() => {
      const subject = take(PATTERNS.subject)
      const parts = []
      let part = simpleSelector()
      while (part) {
        parts.push(part)
        part = simpleSelector()
      }
      if (parts.length === 0) return null
      const result = parts.length === 1 ? parts[0] : { type: 'compound', selectors: parts }
      if (subject) result.subject = true
      return result
    })
  }

  function simpleSelector () {
    if (take(PATTERNS.wildcard)) return { type: 'wildcard' }
    const identifier = take(PATTERNS.identifier)
    if (identifier) return { type: 'identifier', value: identifier[1] }
    return attempt(attribute) || attempt(field) || attempt(pseudoClass)
  }

  function field () {
    if (!take(PATTERNS.field)) return null
    const path = take(PATTERNS.path)
    return path && { type: 'field', name: path[0] }
  }

  function attribute () {
    if (!take(PATTERNS.attributeStart)) return null
    const path = take(PATTERNS.path)
    if (!path) return null
    const name = path[0]
    const condition =
      attempt(() => comparisonWith(PATTERNS.equality, typeValue, regexpValue)) ||
      attempt(() => comparisonWith(PATTERNS.comparison, stringValue, numberValue, wordValue))
    if (!take(PATTERNS.attributeEnd)) return null
    return { type: 'attribute', name, ...condition }
  }

  function comparisonWith (pattern, ...readers) {
    const operator = take(pattern)
    if (!operator) return null
    for (const read of readers) {
      const value = read()
      if (value) return { operator: operator[1], value }
    }
    return null
  }

  function typeValue () {
    const match = take(PATTERNS.type)
    return match && { type: 'type', value: match[1] }
  }

  function regexpValue () {
    const match = take(PATTERNS.regexp)
    return match && { type: 'regexp', value: new RegExp(match[1], match[2]) }
  }

  function stringValue () {
    const match = take(PATTERNS.string)
    return match && { type: 'literal', value: unescape(match[1] ?? match[2]) }
  }

  function numberValue () {
    const match = take(PATTERNS.number)
    return match && { type: 'literal', value: parseFloat(match[0]) }
  }

  function wordValue () {
    const match = take(PATTERNS.word)
    return match && { type: 'literal', value: match[0] }
  }

  function group (type, readItem) {
    const selectors = list(readItem)
    return selectors && take(PATTERNS.closing) ? { type, selectors } : null
  }

  function nthChild (match, direction) {
    return { type: 'nthChild', index: direction * Number(match) }
  }

  function pseudoClass () {
    if (take(PATTERNS.firstChild)) return nthChild(1, 1)
    if (take(PATTERNS.lastChild)) return nthChild(1, -1)
    const fromStart = take(PATTERNS.nthChild)
    if (fromStart) return nthChild(fromStart[1], 1)
    const fromEnd = take(PATTERNS.nthLastChild)
    if (fromEnd) return nthChild(fromEnd[1], -1)
    const grouped =
      attempt(() => take(PATTERNS.not) && group('not', selector)) ||
      attempt(() => take(PATTERNS.matches) && group('matches', selector)) ||
      attempt(() => take(PATTERNS.has) && group('has', relativeSelector))
    if (grouped) return grouped
    const className = take(PATTERNS.className)
    return className && { type: 'class', name: className[1] }
  }

  take(PATTERNS.spaces)
  const selectors = list(selector)
  take(PATTERNS.spaces)
  if (position < input.length) {
    throw new SyntaxError(`Cannot parse the selector "${input}" at position ${position}`)
  }
  if (!selectors) return null
  return selectors.length === 1 ? selectors[0] : { type: 'matches', selectors }
}
