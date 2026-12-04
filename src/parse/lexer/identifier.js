const { Chars } = require('../chars')
const { Context } = require('../constants')
const { Errors, ParseError } = require('../errors')
const { descKeywordTable, maxKeywordLength, minKeywordLength, Token } = require('../token')
const { CharFlags, CharTypes, isIdentifierPart, isIdentifierStart, isIdPart } = require('./charClassifier')
const { advanceChar, consumePossibleSurrogatePair, toHex } = require('./common')

function scanIdentifier (parser, context, isValidAsKeyword) {
  while (isIdPart[advanceChar(parser)]);
  parser.tokenValue = parser.source.slice(parser.tokenIndex, parser.index)

  if (parser.currentChar === Chars.Backslash || parser.currentChar > 0x7e) {
    return scanIdentifierSlowCase(parser, context, 0, isValidAsKeyword)
  }

  const length = parser.index - parser.tokenIndex
  if (length < minKeywordLength || length > maxKeywordLength) return Token.Identifier

  return descKeywordTable.get(parser.tokenValue) ?? Token.Identifier
}

function scanUnicodeIdentifier (parser, context) {
  const cookedChar = scanIdentifierUnicodeEscape(parser)
  if (!isIdentifierStart(cookedChar)) parser.report(Errors.InvalidUnicodeEscapeSequence)
  parser.tokenValue = String.fromCodePoint(cookedChar)
  return scanIdentifierSlowCase(parser, context, 1, CharTypes[cookedChar] & CharFlags.KeywordCandidate)
}

function scanIdentifierSlowCase (parser, context, hasEscape, isValidAsKeyword) {
  let start = parser.index

  while (parser.index < parser.end) {
    if (parser.currentChar === Chars.Backslash) {
      parser.tokenValue += parser.source.slice(start, parser.index)
      hasEscape = 1
      const code = scanIdentifierUnicodeEscape(parser)
      if (!isIdentifierPart(code)) parser.report(Errors.InvalidUnicodeEscapeSequence)
      isValidAsKeyword = isValidAsKeyword && CharTypes[code] & CharFlags.KeywordCandidate
      parser.tokenValue += String.fromCodePoint(code)
      start = parser.index
    } else {
      const merged = consumePossibleSurrogatePair(parser)
      if (merged > 0) {
        if (!isIdentifierPart(merged)) {
          parser.report(Errors.IllegalCharacter, String.fromCodePoint(merged))
        }
        parser.currentChar = merged
        parser.index++
        parser.column++
      } else if (!isIdentifierPart(parser.currentChar)) {
        break
      }
      advanceChar(parser)
    }
  }

  if (parser.index <= parser.end) {
    parser.tokenValue += parser.source.slice(start, parser.index)
  }

  const { length } = parser.tokenValue
  if (isValidAsKeyword && length >= minKeywordLength && length <= maxKeywordLength) {
    const token = descKeywordTable.get(parser.tokenValue)
    if (token === void 0) return Token.Identifier | (hasEscape ? Token.IsEscaped : 0)
    if (!hasEscape) return token

    if (token === Token.AwaitKeyword) {
      if ((context & (Context.Module | Context.InAwaitContext)) === 0) {
        return token | Token.IsEscaped
      }
      return Token.EscapedReserved
    }

    if (context & Context.Strict) {
      if (token === Token.StaticKeyword) {
        return Token.EscapedFutureReserved
      }
      if ((token & Token.FutureReserved) === Token.FutureReserved) {
        return Token.EscapedFutureReserved
      }
      if ((token & Token.Reserved) === Token.Reserved) {
        if (context & Context.AllowEscapedKeyword && (context & Context.InGlobal) === 0) {
          return token | Token.IsEscaped
        } else {
          return Token.EscapedReserved
        }
      }
      if ((token & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
        return token | Token.IsEscaped
      }
      return Token.AnyIdentifier | Token.IsEscaped
    }
    if (
      context & Context.AllowEscapedKeyword &&
      (context & Context.InGlobal) === 0 &&
      (token & Token.Reserved) === Token.Reserved
    ) {
      return token | Token.IsEscaped
    }
    if (token === Token.YieldKeyword) {
      return context & Context.AllowEscapedKeyword
        ? Token.AnyIdentifier | Token.IsEscaped
        : context & Context.InYieldContext
          ? Token.EscapedReserved
          : token | Token.IsEscaped
    }

    if (token === Token.AsyncKeyword) {
      return Token.AnyIdentifier | Token.IsEscaped
    }
    if ((token & Token.FutureReserved) === Token.FutureReserved) {
      return token | Token.Contextual | Token.IsEscaped
    }
    return Token.EscapedReserved
  }
  return Token.Identifier | (hasEscape ? Token.IsEscaped : 0)
}

function scanPrivateIdentifier (parser) {
  let char = advanceChar(parser)
  if (char === Chars.Backslash) return Token.PrivateField

  const merged = consumePossibleSurrogatePair(parser)
  if (merged) char = merged
  if (!isIdentifierStart(char)) parser.report(Errors.MissingPrivateIdentifier)

  return Token.PrivateField
}

function scanIdentifierUnicodeEscape (parser) {
  if (parser.source.charCodeAt(parser.index + 1) !== Chars.LowerU) {
    parser.report(Errors.InvalidUnicodeEscapeSequence)
  }
  parser.currentChar = parser.source.charCodeAt((parser.index += 2))
  parser.column += 2
  return scanUnicodeEscape(parser)
}

function scanUnicodeEscape (parser) {
  let codePoint = 0
  const char = parser.currentChar
  if (char === Chars.LeftBrace) {
    const begin = parser.index - 2
    while (CharTypes[advanceChar(parser)] & CharFlags.Hex) {
      codePoint = (codePoint << 4) | toHex(parser.currentChar)
      if (codePoint > Chars.NonBMPMax)
        throw new ParseError(
          { index: begin, line: parser.line, column: parser.column },
          parser.currentLocation,
          Errors.UnicodeOverflow
        )
    }

    if ((parser.currentChar) !== Chars.RightBrace) {
      throw new ParseError(
        { index: begin, line: parser.line, column: parser.column },
        parser.currentLocation,
        Errors.InvalidHexEscapeSequence
      )
    }
    advanceChar(parser)
    return codePoint
  }

  if ((CharTypes[char] & CharFlags.Hex) === 0) parser.report(Errors.InvalidHexEscapeSequence)

  const char2 = parser.source.charCodeAt(parser.index + 1)
  if ((CharTypes[char2] & CharFlags.Hex) === 0) parser.report(Errors.InvalidHexEscapeSequence)
  const char3 = parser.source.charCodeAt(parser.index + 2)
  if ((CharTypes[char3] & CharFlags.Hex) === 0) parser.report(Errors.InvalidHexEscapeSequence)
  const char4 = parser.source.charCodeAt(parser.index + 3)
  if ((CharTypes[char4] & CharFlags.Hex) === 0) parser.report(Errors.InvalidHexEscapeSequence)

  codePoint = (toHex(char) << 12) | (toHex(char2) << 8) | (toHex(char3) << 4) | toHex(char4)

  parser.currentChar = parser.source.charCodeAt((parser.index += 4))
  parser.column += 4
  return codePoint
}

module.exports = {
  scanIdentifier,
  scanUnicodeIdentifier,
  scanIdentifierSlowCase,
  scanPrivateIdentifier
}
