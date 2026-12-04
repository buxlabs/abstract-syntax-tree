const { Chars } = require('../chars')
const { Context, Flags } = require('../constants')
const { Errors } = require('../errors')
const { Token } = require('../token')
const { isIDStart } = require('../unicode')
const { CommentType, skipMultiLineComment, skipSingleHTMLComment, skipSingleLineComment } = require('./comments')
const { advanceChar, consumeLineFeed, consumePossibleSurrogatePair, isExoticECMAScriptWhitespace, LexerState, NumberKind, scanNewLine } = require('./common')
const { scanIdentifier, scanIdentifierSlowCase, scanPrivateIdentifier, scanUnicodeIdentifier } = require('./identifier')
const { scanNumber } = require('./numeric')
const { scanRegularExpression } = require('./regexp')
const { scanString } = require('./string')
const { scanTemplate } = require('./template')

const TokenLookup = [
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.WhiteSpace,
  Token.LineFeed,
  Token.WhiteSpace,
  Token.WhiteSpace,
  Token.CarriageReturn,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.Illegal,
  Token.WhiteSpace,
  Token.Negate,
  Token.StringLiteral,
  Token.PrivateField,
  Token.Identifier,
  Token.Modulo,
  Token.BitwiseAnd,
  Token.StringLiteral,
  Token.LeftParen,
  Token.RightParen,
  Token.Multiply,
  Token.Add,
  Token.Comma,
  Token.Subtract,
  Token.Period,
  Token.Divide,
  Token.NumericLiteral,
  Token.NumericLiteral,
  Token.NumericLiteral,
  Token.NumericLiteral,
  Token.NumericLiteral,
  Token.NumericLiteral,
  Token.NumericLiteral,
  Token.NumericLiteral,
  Token.NumericLiteral,
  Token.NumericLiteral,
  Token.Colon,
  Token.Semicolon,
  Token.LessThan,
  Token.Assign,
  Token.GreaterThan,
  Token.QuestionMark,
  Token.Decorator,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.Identifier,
  Token.LeftBracket,
  Token.EscapeStart,
  Token.RightBracket,
  Token.BitwiseXor,
  Token.Identifier,
  Token.Template,
  Token.Keyword,
  Token.Keyword,
  Token.Keyword,
  Token.Keyword,
  Token.Keyword,
  Token.Keyword,
  Token.Keyword,
  Token.Identifier,
  Token.Keyword,
  Token.Identifier,
  Token.Identifier,
  Token.Keyword,
  Token.Identifier,
  Token.Keyword,
  Token.Identifier,
  Token.Keyword,
  Token.Identifier,
  Token.Keyword,
  Token.Keyword,
  Token.Keyword,
  Token.Identifier,
  Token.Keyword,
  Token.Keyword,
  Token.Identifier,
  Token.Keyword,
  Token.Keyword,
  Token.LeftBrace,
  Token.BitwiseOr,
  Token.RightBrace,
  Token.Complement,
  Token.Illegal
]

function nextToken (parser, context) {
  parser.flags = (parser.flags | Flags.NewLine) ^ Flags.NewLine
  parser.startIndex = parser.index
  parser.startColumn = parser.column
  parser.startLine = parser.line
  parser.setToken(scanSingleToken(parser, context, LexerState.None))
}

function scanSingleToken (parser, context, state) {
  const isStartOfLine = parser.index === 0

  const { source } = parser

  while (parser.index < parser.end) {
    parser.tokenIndex = parser.index
    parser.tokenColumn = parser.column
    parser.tokenLine = parser.line

    let char = parser.currentChar

    if (char <= 0x7e) {
      const token = TokenLookup[char]

      switch (token) {
        case Token.LeftParen:
        case Token.RightParen:
        case Token.LeftBrace:
        case Token.RightBrace:
        case Token.LeftBracket:
        case Token.RightBracket:
        case Token.Colon:
        case Token.Semicolon:
        case Token.Comma:
        case Token.Complement:
        case Token.Decorator:
        case Token.Illegal:
          advanceChar(parser)
          return token

        case Token.Identifier:
          return scanIdentifier(parser, context, 0)

        case Token.Keyword:
          return scanIdentifier(parser, context, 1)

        case Token.NumericLiteral:
          return scanNumber(parser, context, NumberKind.Decimal | NumberKind.ValidBigIntKind)

        case Token.StringLiteral:
          return scanString(parser, context, char)

        case Token.Template:
          return scanTemplate(parser, context)

        case Token.EscapeStart:
          return scanUnicodeIdentifier(parser, context)

        case Token.PrivateField:
          return scanPrivateIdentifier(parser)

        case Token.WhiteSpace:
          while (advanceChar(parser) === Chars.Space && parser.index + 1 < parser.end);
          break

        case Token.CarriageReturn:
          state |= LexerState.NewLine
          scanNewLine(parser)
          break

        case Token.LineFeed:
          consumeLineFeed(parser)
          state |= LexerState.NewLine
          break

        case Token.LessThan: {
          const ch = advanceChar(parser)
          if (parser.index < parser.end) {
            if (ch === Chars.LessThan) {
              if (parser.index < parser.end && advanceChar(parser) === Chars.EqualSign) {
                advanceChar(parser)
                return Token.ShiftLeftAssign
              }
              return Token.ShiftLeft
            } else if (ch === Chars.EqualSign) {
              advanceChar(parser)
              return Token.LessThanOrEqual
            }
            if (ch === Chars.Exclamation) {
              const index = parser.index + 1
              if (
                parser.options.webcompat &&
                !(context & Context.Module) &&
                index + 1 < parser.end &&
                source.charCodeAt(index) === Chars.Hyphen &&
                source.charCodeAt(index + 1) == Chars.Hyphen
              ) {
                parser.column += 3
                parser.currentChar = source.charCodeAt((parser.index += 3))
                state = skipSingleHTMLComment(parser, source, state, context, CommentType.HTMLOpen, parser.tokenStart)
                continue
              }
              return Token.LessThan
            }
          }
          return Token.LessThan
        }

        case Token.Assign: {
          advanceChar(parser)

          const ch = parser.currentChar

          if (ch === Chars.EqualSign) {
            if (advanceChar(parser) === Chars.EqualSign) {
              advanceChar(parser)
              return Token.StrictEqual
            }
            return Token.LooseEqual
          }
          if (ch === Chars.GreaterThan) {
            advanceChar(parser)
            return Token.Arrow
          }

          return Token.Assign
        }

        case Token.Negate:
          if (advanceChar(parser) !== Chars.EqualSign) {
            return Token.Negate
          }
          if (advanceChar(parser) !== Chars.EqualSign) {
            return Token.LooseNotEqual
          }
          advanceChar(parser)
          return Token.StrictNotEqual

        case Token.Modulo:
          if (advanceChar(parser) !== Chars.EqualSign) return Token.Modulo
          advanceChar(parser)
          return Token.ModuloAssign

        case Token.Multiply: {
          advanceChar(parser)

          if (parser.index >= parser.end) return Token.Multiply

          const ch = parser.currentChar

          if (ch === Chars.EqualSign) {
            advanceChar(parser)
            return Token.MultiplyAssign
          }

          if (ch !== Chars.Asterisk) return Token.Multiply

          if (advanceChar(parser) !== Chars.EqualSign) return Token.Exponentiation

          advanceChar(parser)

          return Token.ExponentiationAssign
        }

        case Token.BitwiseXor:
          if (advanceChar(parser) !== Chars.EqualSign) return Token.BitwiseXor
          advanceChar(parser)
          return Token.BitwiseXorAssign

        case Token.Add: {
          advanceChar(parser)

          const ch = parser.currentChar

          if (ch === Chars.Plus) {
            advanceChar(parser)
            return Token.Increment
          }

          if (ch === Chars.EqualSign) {
            advanceChar(parser)
            return Token.AddAssign
          }

          return Token.Add
        }

        case Token.Subtract: {
          advanceChar(parser)

          const ch = parser.currentChar

          if (ch === Chars.Hyphen) {
            advanceChar(parser)
            if (
              parser.currentChar === Chars.GreaterThan &&
              (state & LexerState.NewLine ||
                isStartOfLine ||
                (parser.getToken() === Token.EOF && parser.line > 1))
            ) {
              if (!parser.options.webcompat) parser.report(Errors.HtmlCommentInWebCompat)
              advanceChar(parser)
              state = skipSingleHTMLComment(parser, source, state, context, CommentType.HTMLClose, parser.tokenStart)
              continue
            }

            return Token.Decrement
          }

          if (ch === Chars.EqualSign) {
            advanceChar(parser)
            return Token.SubtractAssign
          }

          return Token.Subtract
        }

        case Token.Divide: {
          advanceChar(parser)
          if (parser.index < parser.end) {
            const ch = parser.currentChar
            if (ch === Chars.Slash) {
              advanceChar(parser)
              state = skipSingleLineComment(parser, source, state, CommentType.Single, parser.tokenStart)
              continue
            }
            if (ch === Chars.Asterisk) {
              advanceChar(parser)
              state = skipMultiLineComment(parser, source, state)
              continue
            }
            if (context & Context.AllowRegExp) {
              return scanRegularExpression(parser)
            }
            if (ch === Chars.EqualSign) {
              advanceChar(parser)
              return Token.DivideAssign
            }
          }

          return Token.Divide
        }

        case Token.Period: {
          const next = advanceChar(parser)
          if (next >= Chars.Zero && next <= Chars.Nine)
            return scanNumber(parser, context, NumberKind.Float | NumberKind.Decimal)
          if (next === Chars.Period) {
            const index = parser.index + 1
            if (index < parser.end && source.charCodeAt(index) === Chars.Period) {
              parser.column += 2
              parser.currentChar = source.charCodeAt((parser.index += 2))
              return Token.Ellipsis
            }
          }
          return Token.Period
        }

        case Token.BitwiseOr: {
          advanceChar(parser)

          const ch = parser.currentChar

          if (ch === Chars.VerticalBar) {
            advanceChar(parser)

            if (parser.currentChar === Chars.EqualSign) {
              advanceChar(parser)
              return Token.LogicalOrAssign
            }

            return Token.LogicalOr
          }
          if (ch === Chars.EqualSign) {
            advanceChar(parser)
            return Token.BitwiseOrAssign
          }

          return Token.BitwiseOr
        }

        case Token.GreaterThan: {
          advanceChar(parser)

          if (context & Context.InJSXTag) {
            return Token.GreaterThan
          }

          const ch = parser.currentChar

          if (ch === Chars.EqualSign) {
            advanceChar(parser)
            return Token.GreaterThanOrEqual
          }

          if (ch !== Chars.GreaterThan) return Token.GreaterThan

          advanceChar(parser)

          if (parser.index < parser.end) {
            const ch = parser.currentChar

            if (ch === Chars.GreaterThan) {
              if (advanceChar(parser) === Chars.EqualSign) {
                advanceChar(parser)
                return Token.LogicalShiftRightAssign
              }
              return Token.LogicalShiftRight
            }
            if (ch === Chars.EqualSign) {
              advanceChar(parser)
              return Token.ShiftRightAssign
            }
          }

          return Token.ShiftRight
        }

        case Token.BitwiseAnd: {
          advanceChar(parser)

          const ch = parser.currentChar

          if (ch === Chars.Ampersand) {
            advanceChar(parser)

            if (parser.currentChar === Chars.EqualSign) {
              advanceChar(parser)
              return Token.LogicalAndAssign
            }

            return Token.LogicalAnd
          }

          if (ch === Chars.EqualSign) {
            advanceChar(parser)
            return Token.BitwiseAndAssign
          }

          return Token.BitwiseAnd
        }

        case Token.QuestionMark: {
          let ch = advanceChar(parser)
          if (ch === Chars.QuestionMark) {
            advanceChar(parser)

            if (parser.currentChar === Chars.EqualSign) {
              advanceChar(parser)
              return Token.CoalesceAssign
            }

            return Token.Coalesce
          }

          if (ch === Chars.Period) {
            const index = parser.index + 1
            if (index < parser.end) {
              ch = source.charCodeAt(index)
              if (!(ch >= Chars.Zero && ch <= Chars.Nine)) {
                advanceChar(parser)
                return Token.QuestionMarkPeriod
              }
            }
          }

          return Token.QuestionMark
        }

        default:
      }
    } else {
      if ((char ^ Chars.LineSeparator) <= 1) {
        state |= LexerState.NewLine
        scanNewLine(parser)
        continue
      }

      const merged = consumePossibleSurrogatePair(parser)
      if (merged > 0) char = merged

      if (isIDStart(char)) {
        parser.tokenValue = ''
        return scanIdentifierSlowCase(parser, context, 0, 0)
      }

      if (isExoticECMAScriptWhitespace(char)) {
        advanceChar(parser)
        continue
      }

      parser.report(Errors.IllegalCharacter, String.fromCodePoint(char))
    }
  }

  return Token.EOF
}

module.exports = {
  nextToken,
  scanSingleToken
}
