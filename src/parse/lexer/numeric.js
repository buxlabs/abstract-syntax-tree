const { Chars } = require('../chars')
const { Context, Flags } = require('../constants')
const { Errors, ParseError } = require('../errors')
const { Token } = require('../token')
const { CharFlags, CharTypes, isIdentifierStart } = require('./charClassifier')
const { advanceChar, NumberKind, toHex } = require('./common')

function scanNumber (parser, context, kind) {
  let char = parser.currentChar
  let value = 0
  let digit = 9
  let atStart = kind & NumberKind.Float ? 0 : 1
  let digits = 0
  let allowSeparator = 0

  if (kind & NumberKind.Float) {
    value = '.' + scanDecimalDigitsOrSeparator(parser, char)
    char = parser.currentChar
    if (char === Chars.LowerN) parser.report(Errors.InvalidBigInt)
  } else {
    if (char === Chars.Zero) {
      char = advanceChar(parser)

      if ((char | 32) === Chars.LowerX) {
        kind = NumberKind.Hex | NumberKind.ValidBigIntKind
        char = advanceChar(parser)
        while (CharTypes[char] & (CharFlags.Hex | CharFlags.Underscore)) {
          if (char === Chars.Underscore) {
            if (!allowSeparator) parser.report(Errors.ContinuousNumericSeparator)
            allowSeparator = 0
            char = advanceChar(parser)
            continue
          }
          allowSeparator = 1
          value = value * 0x10 + toHex(char)
          digits++
          char = advanceChar(parser)
        }

        if (digits === 0 || !allowSeparator) {
          parser.report(digits === 0 ? Errors.MissingHexDigits : Errors.TrailingNumericSeparator)
        }
      } else if ((char | 32) === Chars.LowerO) {
        kind = NumberKind.Octal | NumberKind.ValidBigIntKind
        char = advanceChar(parser)
        while (CharTypes[char] & (CharFlags.Octal | CharFlags.Underscore)) {
          if (char === Chars.Underscore) {
            if (!allowSeparator) {
              parser.report(Errors.ContinuousNumericSeparator)
            }
            allowSeparator = 0
            char = advanceChar(parser)
            continue
          }
          allowSeparator = 1
          value = value * 8 + (char - Chars.Zero)
          digits++
          char = advanceChar(parser)
        }
        if (digits === 0 || !allowSeparator) {
          parser.report(digits === 0 ? Errors.Unexpected : Errors.TrailingNumericSeparator)
        }
      } else if ((char | 32) === Chars.LowerB) {
        kind = NumberKind.Binary | NumberKind.ValidBigIntKind
        char = advanceChar(parser)
        while (CharTypes[char] & (CharFlags.Binary | CharFlags.Underscore)) {
          if (char === Chars.Underscore) {
            if (!allowSeparator) {
              parser.report(Errors.ContinuousNumericSeparator)
            }
            allowSeparator = 0
            char = advanceChar(parser)
            continue
          }
          allowSeparator = 1
          value = value * 2 + (char - Chars.Zero)
          digits++
          char = advanceChar(parser)
        }
        if (digits === 0 || !allowSeparator) {
          parser.report(digits === 0 ? Errors.Unexpected : Errors.TrailingNumericSeparator)
        }
      } else if (CharTypes[char] & CharFlags.Octal) {
        if (context & Context.Strict) parser.report(Errors.StrictOctalEscape)
        kind = NumberKind.ImplicitOctal
        while (CharTypes[char] & CharFlags.Decimal) {
          if (CharTypes[char] & CharFlags.ImplicitOctalDigits) {
            kind = NumberKind.NonOctalDecimal
            atStart = 0
            break
          }
          value = value * 8 + (char - Chars.Zero)
          char = advanceChar(parser)
        }
      } else if (CharTypes[char] & CharFlags.ImplicitOctalDigits) {
        if (context & Context.Strict) parser.report(Errors.StrictOctalEscape)
        parser.flags |= Flags.Octal
        kind = NumberKind.NonOctalDecimal
      } else if (char === Chars.Underscore) {
        parser.report(Errors.Unexpected)
      }
    }

    if (kind & NumberKind.DecimalNumberKind) {
      if (atStart) {
        while (digit >= 0 && CharTypes[char] & (CharFlags.Decimal | CharFlags.Underscore)) {
          if (char === Chars.Underscore) {
            char = advanceChar(parser)
            if (char === Chars.Underscore || kind & NumberKind.NonOctalDecimal) {
              throw new ParseError(
                parser.currentLocation,
                { index: parser.index + 1, line: parser.line, column: parser.column },
                Errors.ContinuousNumericSeparator
              )
            }
            allowSeparator = 1
            continue
          }
          allowSeparator = 0
          value = 10 * value + (char - Chars.Zero)
          char = advanceChar(parser);
          --digit
        }

        if (allowSeparator) {
          throw new ParseError(
            parser.currentLocation,
            { index: parser.index + 1, line: parser.line, column: parser.column },
            Errors.TrailingNumericSeparator
          )
        }

        if (digit >= 0 && !isIdentifierStart(char) && char !== Chars.Period) {
          parser.tokenValue = value
          if (parser.options.raw) parser.tokenRaw = parser.source.slice(parser.tokenIndex, parser.index)
          return Token.NumericLiteral
        }
      }

      value += scanDecimalDigitsOrSeparator(parser, char)

      char = parser.currentChar

      if (char === Chars.Period) {
        if (advanceChar(parser) === Chars.Underscore) parser.report(Errors.Unexpected)
        kind = NumberKind.Float
        value += '.' + scanDecimalDigitsOrSeparator(parser, parser.currentChar)
        char = parser.currentChar
      }
    }
  }
  const end = parser.index

  let isBigInt = 0

  if (char === Chars.LowerN && kind & NumberKind.ValidBigIntKind) {
    isBigInt = 1
    char = advanceChar(parser)
  } else {
    if ((char | 32) === Chars.LowerE) {
      char = advanceChar(parser)

      if (CharTypes[char] & CharFlags.Exponent) char = advanceChar(parser)

      const { index } = parser

      if ((CharTypes[char] & CharFlags.Decimal) === 0) parser.report(Errors.MissingExponent)

      value += parser.source.substring(end, index) + scanDecimalDigitsOrSeparator(parser, char)

      char = parser.currentChar
    }
  }

  if ((parser.index < parser.end && CharTypes[char] & CharFlags.Decimal) || isIdentifierStart(char)) {
    parser.report(Errors.IDStartAfterNumber)
  }

  if (isBigInt) {
    parser.tokenRaw = parser.source.slice(parser.tokenIndex, parser.index)
    parser.tokenValue = BigInt(parser.tokenRaw.slice(0, -1).replaceAll('_', ''))
    return Token.BigIntLiteral
  }

  parser.tokenValue =
    kind & (NumberKind.ImplicitOctal | NumberKind.Binary | NumberKind.Hex | NumberKind.Octal)
      ? value
      : kind & NumberKind.NonOctalDecimal
        ? parseFloat(parser.source.substring(parser.tokenIndex, parser.index))
        : +value

  if (parser.options.raw) parser.tokenRaw = parser.source.slice(parser.tokenIndex, parser.index)

  return Token.NumericLiteral
}

function scanDecimalDigitsOrSeparator (parser, char) {
  let allowSeparator = 0
  let start = parser.index
  let ret = ''
  while (CharTypes[char] & (CharFlags.Decimal | CharFlags.Underscore)) {
    if (char === Chars.Underscore) {
      const { index } = parser
      char = advanceChar(parser)
      if (char === Chars.Underscore) {
        throw new ParseError(
          parser.currentLocation,
          { index: parser.index + 1, line: parser.line, column: parser.column },
          Errors.ContinuousNumericSeparator
        )
      }
      allowSeparator = 1
      ret += parser.source.substring(start, index)
      start = parser.index
      continue
    }
    allowSeparator = 0
    char = advanceChar(parser)
  }

  if (allowSeparator) {
    throw new ParseError(
      parser.currentLocation,
      { index: parser.index + 1, line: parser.line, column: parser.column },
      Errors.TrailingNumericSeparator
    )
  }

  return ret + parser.source.substring(start, parser.index)
}

module.exports = {
  scanNumber
}
