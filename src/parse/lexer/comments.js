const { Chars } = require('../chars')
const { Errors } = require('../errors')
const { CharFlags, CharTypes } = require('./charClassifier')
const { advanceChar, consumeLineFeed, LexerState, scanNewLine } = require('./common')

function skipHashBang (parser) {
  const { source } = parser
  if (parser.currentChar === Chars.Hash && source.charCodeAt(parser.index + 1) === Chars.Exclamation) {
    advanceChar(parser)
    advanceChar(parser)
    skipSingleLineComment(parser, source, LexerState.None)
  }
}

function skipSingleLineComment (parser, source, state) {
  parser.tokenIndex = parser.index
  parser.tokenLine = parser.line
  parser.tokenColumn = parser.column
  while (parser.index < parser.end) {
    if (CharTypes[parser.currentChar] & CharFlags.LineTerminator) {
      const isCR = parser.currentChar === Chars.CarriageReturn
      scanNewLine(parser)
      if (isCR && parser.index < parser.end && parser.currentChar === Chars.LineFeed)
        parser.currentChar = source.charCodeAt(++parser.index)
      break
    } else if ((parser.currentChar ^ Chars.LineSeparator) <= 1) {
      scanNewLine(parser)
      break
    }
    advanceChar(parser)
    parser.tokenIndex = parser.index
    parser.tokenLine = parser.line
    parser.tokenColumn = parser.column
  }
  return state | LexerState.NewLine
}

function skipMultiLineComment (parser, source, state) {
  while (parser.index < parser.end) {
    if (parser.currentChar < 0x2b) {
      let skippedOneAsterisk = false
      while (parser.currentChar === Chars.Asterisk) {
        skippedOneAsterisk = true
        if (advanceChar(parser) === Chars.Slash) {
          advanceChar(parser)
          parser.tokenIndex = parser.index
          parser.tokenLine = parser.line
          parser.tokenColumn = parser.column
          return state
        }
      }

      if (skippedOneAsterisk) {
        continue
      }

      if (CharTypes[parser.currentChar] & CharFlags.LineTerminator) {
        state |= LexerState.NewLine
        if (parser.currentChar === Chars.CarriageReturn) {
          scanNewLine(parser)
        } else {
          consumeLineFeed(parser)
        }
      } else {
        advanceChar(parser)
      }
    } else if ((parser.currentChar ^ Chars.LineSeparator) <= 1) {
      state |= LexerState.NewLine
      scanNewLine(parser)
    } else {
      advanceChar(parser)
    }
  }

  parser.report(Errors.UnterminatedComment)
}

module.exports = {
  skipHashBang,
  skipSingleLineComment,
  skipMultiLineComment
}
