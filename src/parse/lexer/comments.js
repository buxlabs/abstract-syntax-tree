const { Chars } = require('../chars')
const { Context } = require('../constants')
const { Errors } = require('../errors')
const { CharFlags, CharTypes } = require('./charClassifier')
const { advanceChar, consumeLineFeed, LexerState, scanNewLine } = require('./common')

const CommentType = {
  Single: 0,
  Multi: 1,
  HTMLOpen: 2,
  HTMLClose: 3,
  HashBang: 4
}

const CommentTypes = ['SingleLine', 'MultiLine', 'HTMLOpen', 'HTMLClose', 'HashbangComment']

function skipHashBang (parser) {
  const { source } = parser
  if (parser.currentChar === Chars.Hash && source.charCodeAt(parser.index + 1) === Chars.Exclamation) {
    advanceChar(parser)
    advanceChar(parser)
    skipSingleLineComment(parser, source, LexerState.None, CommentType.HashBang, parser.tokenStart)
  }
}

function skipSingleHTMLComment (parser, source, state, context, type, start) {
  if (context & Context.Module) parser.report(Errors.Unexpected)
  return skipSingleLineComment(parser, source, state, type, start)
}

function skipSingleLineComment (parser, source, state, type, start) {
  const { index } = parser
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
  if (parser.options.onComment) {
    const loc = {
      start: {
        line: start.line,
        column: start.column
      },
      end: {
        line: parser.tokenLine,
        column: parser.tokenColumn
      }
    }
    parser.options.onComment(
      CommentTypes[type & 0xff],
      source.slice(index, parser.tokenIndex),
      start.index,
      parser.tokenIndex,
      loc
    )
  }
  return state | LexerState.NewLine
}

function skipMultiLineComment (parser, source, state) {
  const { index } = parser
  while (parser.index < parser.end) {
    if (parser.currentChar < 0x2b) {
      let skippedOneAsterisk = false
      while (parser.currentChar === Chars.Asterisk) {
        skippedOneAsterisk = true
        if (advanceChar(parser) === Chars.Slash) {
          advanceChar(parser)
          if (parser.options.onComment) {
            const loc = {
              start: {
                line: parser.tokenLine,
                column: parser.tokenColumn
              },
              end: {
                line: parser.line,
                column: parser.column
              }
            }
            parser.options.onComment(
              CommentTypes[CommentType.Multi & 0xff],
              source.slice(index, parser.index - 2),
              index - 2,
              parser.index,
              loc
            )
          }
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
  CommentType,
  skipHashBang,
  skipSingleHTMLComment,
  skipSingleLineComment,
  skipMultiLineComment
}
