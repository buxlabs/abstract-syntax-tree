const { Chars } = require('../chars')
const { Context } = require('../constants')
const { Errors } = require('../errors')
const { Token } = require('../token')
const { advanceChar } = require('./common')
const { Escape, handleStringError, parseEscape } = require('./string')

function scanTemplate (parser, context) {
  const { index: start } = parser
  let token = Token.TemplateSpan
  let ret = ''
  let hasCarriageReturn = false
  parser.templateEscapeError = undefined

  let char = advanceChar(parser)

  while (char !== Chars.Backtick) {
    if (char === Chars.Dollar && parser.source.charCodeAt(parser.index + 1) === Chars.LeftBrace) {
      advanceChar(parser)
      token = Token.TemplateContinuation
      break
    } else if (char === Chars.Backslash) {
      char = advanceChar(parser)
      if (char === Chars.CarriageReturn) hasCarriageReturn = true
      if (char > 0x7e && char !== Chars.LineSeparator && char !== Chars.ParagraphSeparator) {
        ret += String.fromCodePoint(char)
      } else {
        const { index, line, column } = parser
        const code = parseEscape(parser, context | Context.Strict, char, 1)
        if (code >= 0) {
          ret += String.fromCodePoint(code)
        } else if (code !== Escape.Empty) {
          try {
            handleStringError(parser, code, 1)
          } catch (error) {
            parser.templateEscapeError = error
          }
          parser.index = index
          parser.line = line
          parser.column = column
          ret = null
          char = scanBadTemplate(parser, char, () => {
            hasCarriageReturn = true
          })
          if (char < 0) token = Token.TemplateContinuation
          break
        }
      }
    } else if (parser.index < parser.end) {
      if (char === Chars.CarriageReturn) hasCarriageReturn = true
      if (char === Chars.CarriageReturn && parser.source.charCodeAt(parser.index + 1) === Chars.LineFeed) {
        parser.currentChar = parser.source.charCodeAt(++parser.index)
      }
      if (char === Chars.CarriageReturn) char = Chars.LineFeed

      if (((char & 83) < 3 && char === Chars.LineFeed) || (char ^ Chars.LineSeparator) <= 1) {
        parser.column = -1
        parser.line++
      }
      ret += String.fromCodePoint(char)
    }
    if (parser.index >= parser.end) parser.report(Errors.UnterminatedTemplate)
    char = advanceChar(parser)
  }

  advanceChar(parser)
  parser.tokenValue = ret

  const tokenRaw = parser.source.slice(start + 1, parser.index - (token === Token.TemplateSpan ? 1 : 2))
  parser.tokenRaw = hasCarriageReturn ? tokenRaw.replaceAll(/\r\n?/g, '\n') : tokenRaw

  return token
}

function scanBadTemplate (parser, ch, onCarriageReturn) {
  while (ch !== Chars.Backtick) {
    if (ch === Chars.Backslash) {
      ch = advanceChar(parser)
    } else if (ch === Chars.Dollar) {
      const index = parser.index + 1
      if (index < parser.end && parser.source.charCodeAt(index) === Chars.LeftBrace) {
        parser.index = index
        parser.column++
        return -ch
      }
    }

    switch (ch) {
      case Chars.CarriageReturn:
        onCarriageReturn()
        break
      case Chars.LineFeed:
      case Chars.LineSeparator:
      case Chars.ParagraphSeparator:
        parser.column = -1
        parser.line++

      default:
    }
    if (parser.index >= parser.end) parser.report(Errors.UnterminatedTemplate)
    ch = advanceChar(parser)
  }

  return ch
}

function scanTemplateTail (parser, context) {
  if (parser.index >= parser.end) parser.report(Errors.Unexpected)
  parser.index--
  parser.column--
  return scanTemplate(parser, context)
}

module.exports = {
  scanTemplate,
  scanTemplateTail
}
