const { Chars } = require('../chars')
const { Flags } = require('../constants')
const { Token } = require('../token')

const LexerState = {
  None: 0,
  NewLine: 1 << 0
}

const NumberKind = {}
NumberKind.ImplicitOctal = 1 << 0
NumberKind.Binary = 1 << 1
NumberKind.Octal = 1 << 2
NumberKind.Hex = 1 << 3
NumberKind.Decimal = 1 << 4
NumberKind.NonOctalDecimal = 1 << 5
NumberKind.Float = 1 << 6
NumberKind.ValidBigIntKind = 1 << 7
NumberKind.DecimalNumberKind = NumberKind.Decimal | NumberKind.NonOctalDecimal

function advanceChar (parser) {
  parser.column++
  return (parser.currentChar = parser.source.charCodeAt(++parser.index))
}

function consumePossibleSurrogatePair (parser) {
  const hi = parser.currentChar
  if ((hi & 0xfc00) !== Chars.LeadSurrogateMin) return Chars.Null
  const lo = parser.source.charCodeAt(parser.index + 1)
  if ((lo & 0xfc00) !== Chars.TrailSurrogateMin) return Chars.Null
  return Chars.NonBMPMin + ((hi & 0x3ff) << 10) + (lo & 0x3ff)
}

function consumeLineFeed (parser) {
  const isAfterCR = parser.source.charCodeAt(parser.index - 1) === Chars.CarriageReturn
  parser.currentChar = parser.source.charCodeAt(++parser.index)
  parser.flags |= Flags.NewLine
  if (!isAfterCR) {
    parser.column = 0
    parser.line++
  }
}

function scanNewLine (parser) {
  parser.flags |= Flags.NewLine
  parser.currentChar = parser.source.charCodeAt(++parser.index)
  parser.column = 0
  parser.line++
}

function isExoticECMAScriptWhitespace (ch) {
  return (
    ch === Chars.NonBreakingSpace ||
    ch === Chars.ZeroWidthNoBreakSpace ||
    ch === Chars.NextLine ||
    ch === Chars.Ogham ||
    (ch >= Chars.EnQuad && ch <= Chars.ZeroWidthSpace) ||
    ch === Chars.NarrowNoBreakSpace ||
    ch === Chars.MathematicalSpace ||
    ch === Chars.IdeographicSpace ||
    ch === Chars.ThinSpace ||
    ch === Chars.ByteOrderMark
  )
}

function toHex (code) {
  return code < Chars.UpperA ? code - Chars.Zero : (code - Chars.UpperA + 10) & 0xf
}

function convertTokenType (t) {
  switch (t) {
    case Token.NumericLiteral:
      return 'NumericLiteral'
    case Token.StringLiteral:
      return 'StringLiteral'
    case Token.FalseKeyword:
    case Token.TrueKeyword:
      return 'BooleanLiteral'
    case Token.NullKeyword:
      return 'NullLiteral'
    case Token.RegularExpression:
      return 'RegularExpression'
    case Token.TemplateContinuation:
    case Token.TemplateSpan:
    case Token.Template:
      return 'TemplateLiteral'
    default:
      if ((t & Token.IsIdentifier) === Token.IsIdentifier) return 'Identifier'
      if ((t & Token.Keyword) === Token.Keyword) return 'Keyword'

      return 'Punctuator'
  }
}

module.exports = {
  LexerState,
  NumberKind,
  advanceChar,
  consumePossibleSurrogatePair,
  consumeLineFeed,
  scanNewLine,
  isExoticECMAScriptWhitespace,
  toHex,
  convertTokenType
}
