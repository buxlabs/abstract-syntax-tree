const { Context } = require('../constants')
const { Errors, ParseError } = require('../errors')
const { nextToken } = require('../lexer/scan')
const { Token } = require('../token')
const { KeywordDescTable } = require('../token')

function save (parser) {
  return {
    token: parser.token,
    flags: parser.flags,
    index: parser.index,
    line: parser.line,
    column: parser.column,
    startIndex: parser.startIndex,
    tokenIndex: parser.tokenIndex,
    startColumn: parser.startColumn,
    tokenColumn: parser.tokenColumn,
    tokenLine: parser.tokenLine,
    startLine: parser.startLine,
    tokenValue: parser.tokenValue,
    tokenRaw: parser.tokenRaw,
    tokenRegExp: parser.tokenRegExp,
    templateEscapeError: parser.templateEscapeError,
    currentChar: parser.currentChar,
    assignable: parser.assignable,
    destructible: parser.destructible,
    lastOnToken: parser.lastOnToken,
    strictReservedRange: parser.strictReservedRange,
    firstAwaitLocation: parser.firstAwaitLocation,
    firstYieldLocation: parser.firstYieldLocation,
    lastYieldIndex: parser.lastYieldIndex,
    lastAwaitIndex: parser.lastAwaitIndex
  }
}

function restore (parser, saved) {
  Object.assign(parser, saved)
}

function attempt (parser, run) {
  const saved = save(parser)
  const { options } = parser
  const { onToken, onComment } = options
  const events = []
  if (onToken) options.onToken = (...values) => events.push([onToken, values])
  if (onComment) options.onComment = (...values) => events.push([onComment, values])
  const limit = Error.stackTraceLimit
  Error.stackTraceLimit = 0
  let result = null
  try {
    result = run()
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
  } finally {
    Error.stackTraceLimit = limit
    if (onToken) options.onToken = onToken
    if (onComment) options.onComment = onComment
  }
  if (result === null || result === false) {
    restore(parser, saved)
    return null
  }
  for (const [listener, values] of events) listener(...values)
  return result
}

function lookahead (parser, run) {
  const saved = save(parser)
  const { options } = parser
  const { onToken, onComment } = options
  if (onToken) options.onToken = () => {}
  if (onComment) options.onComment = () => {}
  const limit = Error.stackTraceLimit
  Error.stackTraceLimit = 0
  try {
    return run()
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    return false
  } finally {
    Error.stackTraceLimit = limit
    if (onToken) options.onToken = onToken
    if (onComment) options.onComment = onComment
    restore(parser, saved)
  }
}

function isWord (parser, word) {
  const token = parser.getToken()
  return parser.tokenValue === word &&
    (token & Token.IsEscaped) === 0 &&
    (token & (Token.IsIdentifier | Token.Keyword)) !== 0
}

function isName (parser) {
  return (parser.getToken() & (Token.IsIdentifier | Token.Keyword)) !== 0 ||
    parser.getToken() === Token.EscapedReserved ||
    parser.getToken() === Token.EscapedFutureReserved
}

function isIdentifierToken (parser) {
  const token = parser.getToken()
  return (token & Token.IsIdentifier) !== 0 || (token & Token.FutureReserved) === Token.FutureReserved
}

function onNewLine (parser) {
  return (parser.flags & 1) !== 0
}

function startsWithAngle (parser, character) {
  return parser.source.charCodeAt(parser.tokenIndex) === character
}

function splitToken (parser, context, token) {
  parser.index = parser.tokenIndex + 1
  parser.line = parser.tokenLine
  parser.column = parser.tokenColumn + 1
  parser.currentChar = parser.source.charCodeAt(parser.index)
  if (parser.lastOnToken) {
    parser.lastOnToken = ['Punctuator', parser.tokenIndex, parser.index, {
      start: { line: parser.tokenLine, column: parser.tokenColumn },
      end: { line: parser.line, column: parser.column }
    }]
  }
  parser.token = token
  nextToken(parser, context)
}

function isOpeningAngle (parser) {
  const token = parser.getToken()
  return token === Token.LessThan || token === Token.ShiftLeft
}

function openAngle (parser, context) {
  if (parser.getToken() === Token.LessThan) return nextToken(parser, context)
  if (parser.getToken() === Token.ShiftLeft) return splitToken(parser, context, Token.LessThan)
  parser.report(Errors.ExpectedToken, '<')
}

function closeAngle (parser, context) {
  const token = parser.getToken()
  if (token === Token.GreaterThan) return nextToken(parser, context)
  if (startsWithAngle(parser, 62) && token !== Token.EOF) return splitToken(parser, context, Token.GreaterThan)
  parser.report(Errors.ExpectedToken, '>')
}

module.exports = {
  Context,
  Errors,
  ParseError,
  KeywordDescTable,
  Token,
  nextToken,
  save,
  restore,
  attempt,
  lookahead,
  isWord,
  isName,
  isIdentifierToken,
  onNewLine,
  isOpeningAngle,
  openAngle,
  closeAngle
}
