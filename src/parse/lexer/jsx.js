const { Chars } = require('../chars')
const { Flags } = require('../constants')
const { Errors } = require('../errors')
const { Token } = require('../token')
const { CharFlags, CharTypes } = require('./charClassifier')
const { decodeHTMLStrict } = require('./decodeHTML')
const { advanceChar, consumeLineFeed, LexerState, scanNewLine, scanSingleToken } = require('./')

function scanJSXAttributeValue (parser, context) {
  parser.startIndex = parser.tokenIndex = parser.index
  parser.startColumn = parser.tokenColumn = parser.column
  parser.startLine = parser.tokenLine = parser.line
  parser.setToken(
    CharTypes[parser.currentChar] & CharFlags.StringLiteral
      ? scanJSXString(parser)
      : scanSingleToken(parser, context, LexerState.None)
  )
  return parser.getToken()
}

function scanJSXString (parser) {
  const quote = parser.currentChar
  let char = advanceChar(parser)
  const start = parser.index
  while (char !== quote) {
    if (parser.index >= parser.end) parser.report(Errors.UnterminatedString)

    if (char === Chars.CarriageReturn) {
      if (parser.source.charCodeAt(parser.index + 1) === Chars.LineFeed) advanceChar(parser)
      parser.column = -1
      parser.line++
    } else if (char === Chars.LineFeed || char === Chars.LineSeparator || char === Chars.ParagraphSeparator) {
      parser.column = -1
      parser.line++
    }

    char = advanceChar(parser)
  }

  if (char !== quote) parser.report(Errors.UnterminatedString)
  parser.tokenValue = decodeHTMLStrict(parser.source.slice(start, parser.index))
  advanceChar(parser)
  if (parser.options.raw) parser.tokenRaw = parser.source.slice(parser.tokenIndex, parser.index)
  return Token.StringLiteral
}

function nextJSXToken (parser) {
  parser.startIndex = parser.tokenIndex = parser.index
  parser.startColumn = parser.tokenColumn = parser.column
  parser.startLine = parser.tokenLine = parser.line

  if (parser.index >= parser.end) {
    parser.setToken(Token.EOF)
    return
  }

  if (parser.currentChar === Chars.LessThan) {
    advanceChar(parser)
    parser.setToken(Token.LessThan)
    return
  }

  if (parser.currentChar === Chars.LeftBrace) {
    advanceChar(parser)
    parser.setToken(Token.LeftBrace)
    return
  }

  if (parser.currentChar === Chars.RightBrace) {
    parser.report(Errors.UnexpectedRightBraceInJSXText)
  }

  if (parser.currentChar === Chars.GreaterThan) {
    parser.report(Errors.UnexpectedGreaterThanInJSXText)
  }

  let hasCarriageReturn = false

  while (parser.index < parser.end) {
    const char = parser.source.charCodeAt(parser.index)

    if (char === Chars.CarriageReturn) {
      hasCarriageReturn = true
      scanNewLine(parser)
    } else if (char === Chars.LineFeed) {
      consumeLineFeed(parser)
    } else if (char === Chars.LineSeparator || char === Chars.ParagraphSeparator) {
      parser.flags |= Flags.NewLine
      parser.currentChar = parser.source.charCodeAt(++parser.index)
      parser.column = 0
      parser.line++
    } else {
      advanceChar(parser)
    }

    if (CharTypes[parser.currentChar] & CharFlags.JSXToken) break
  }

  if (parser.tokenIndex === parser.index) parser.report(Errors.Unexpected)

  const sourceSlice = parser.source.slice(parser.tokenIndex, parser.index)
  const raw = hasCarriageReturn ? sourceSlice.replaceAll('\r\n', '\n') : sourceSlice
  if (parser.options.raw) parser.tokenRaw = raw
  parser.tokenValue = decodeHTMLStrict(raw)
  parser.setToken(Token.JSXText)
}

function rescanJSXIdentifier (parser) {
  if (parser.getToken() & Token.IsIdentifier) {
    const { index } = parser
    let char = parser.currentChar
    while (CharTypes[char] & (CharFlags.Hyphen | CharFlags.IdentifierPart)) {
      char = advanceChar(parser)
    }
    parser.tokenValue += parser.source.slice(index, parser.index)
    parser.setToken(Token.Identifier, true)
  }
  return parser.getToken()
}

module.exports = {
  scanJSXAttributeValue,
  nextJSXToken,
  rescanJSXIdentifier
}
