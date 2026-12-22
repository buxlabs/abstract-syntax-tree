const { scanSingleToken, nextToken } = require('./scan')
const { skipHashBang } = require('./comments')
const { advanceChar, consumeLineFeed, scanNewLine, LexerState } = require('./common')

module.exports = {
  scanSingleToken,
  nextToken,
  skipHashBang,
  advanceChar,
  consumeLineFeed,
  scanNewLine,
  LexerState
}
