const { AssignmentTargetKind, DestructuringKind, Flags } = require('./constants')
const { Errors, ParseError } = require('./errors')
const { Features } = require('./features')
const { normalizeOptions } = require('./options')
const { Token } = require('./token')
const { PrivateScope } = require('./PrivateScope')
const { Scope } = require('./Scope')

class Parser {
  lastToken = null

  options

  token = Token.EOF
  flags = Flags.None

  features = Features.None

  typescript = false

  typescriptAmbient = 0

  typescriptConsequent = false

  typescriptNames = null

  typescriptFailures = null

  index = 0

  line = 1

  column = 0

  startIndex = 0

  end = 0

  tokenIndex = 0

  startColumn = 0

  tokenColumn = 0

  tokenLine = 1

  startLine = 1

  tokenValue = ''

  tokenRaw = ''

  templateEscapeError = undefined

  tokenRegExp = void 0

  currentChar = 0

  exportedNames = new Set()

  exportedBindings = new Set()

  assignable = AssignmentTargetKind.None

  destructible = DestructuringKind.None

  strictReservedRange = null

  firstAwaitLocation = null

  firstYieldLocation = null

  lastYieldIndex = -1

  lastAwaitIndex = -1

  leadingDecorators = { decorators: [] }

  constructor (source, rawOptions = {}, tokens = undefined) {
    this.source = source
    this.tokens = tokens
    this.end = source.length
    this.currentChar = source.charCodeAt(0)
    this.options = normalizeOptions(rawOptions)
    this.features = this.options.features
    this.typescript = Boolean(this.options.typescript)
  }

  getToken () {
    return this.token
  }

  setToken (value, replaceLast = false) {
    this.token = value

    if (this.tokens) this.recordToken(value, replaceLast)

    return value
  }

  recordToken (value, replaceLast) {
    if (value === Token.EOF) {
      this.flushToken()
      return
    }
    if (!replaceLast) this.flushToken()
    this.lastToken = { start: this.tokenIndex, end: this.index }
  }

  flushToken () {
    if (this.lastToken) this.tokens.push(this.lastToken)
    this.lastToken = null
  }

  get tokenStart () {
    return {
      index: this.tokenIndex,
      line: this.tokenLine,
      column: this.tokenColumn
    }
  }

  get startPosition () {
    return {
      index: this.startIndex,
      line: this.startLine,
      column: this.startColumn
    }
  }

  get currentLocation () {
    return { index: this.index, line: this.line, column: this.column }
  }

  finishNode (node, start, end) {
    const { ranges } = this.options
    if (ranges) {
      const endIndex = end ? end.index : this.startIndex
      if (ranges.start) node.start = start.index
      if (ranges.end) node.end = endIndex
      if (ranges.range) node.range = [start.index, endIndex]
    }

    if (this.options.loc) {
      node.loc = {
        start: {
          line: start.line,
          column: start.column
        },
        end: end ? { line: end.line, column: end.column } : { line: this.startLine, column: this.startColumn }
      }

      if (this.options.source) {
        node.loc.source = this.options.source
      }
    }

    return node
  }

  addBindingToExports (name) {
    this.exportedBindings.add(name)
  }

  declareUnboundVariable (name) {
    const { exportedNames } = this

    if (exportedNames.has(name) && !this.typescript) {
      this.report(Errors.DuplicateExportBinding, name)
    }

    exportedNames.add(name)
  }

  report (type, ...params) {
    if (this.typescriptAmbient > 0 && type === Errors.StrictEvalArguments) return
    throw new ParseError(this.tokenStart, this.currentLocation, type, ...params)
  }

  createScopeIfLexical (type, parent) {
    if (this.options.lexical) {
      return this.createScope(type, parent)
    }

    return undefined
  }

  createScope (type, parent) {
    return new Scope(this, type, parent)
  }

  createPrivateScopeIfLexical (parent) {
    if (this.options.lexical) {
      return new PrivateScope(this, parent)
    }

    return undefined
  }

  cloneIdentifier (original) {
    return copyOf(original)
  }

  cloneStringLiteral (original) {
    return copyOf(original)
  }
}

function copyOf (value) {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map(copyOf)
  const copy = {}
  for (const key in value) copy[key] = copyOf(value[key])
  return copy
}

module.exports = {
  Parser,
}
