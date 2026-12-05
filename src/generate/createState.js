const defaultGenerator = require('./generator')
const { EXPRESSIONS_PRECEDENCE } = require('./precedence')
const trackPositions = require('./trackPositions')

function isPartOfWord (character) {
  return /[$\p{ID_Continue}]/u.test(character)
}

function wouldJoin (last, first) {
  if (isPartOfWord(last) && isPartOfWord(first)) return true
  if ((last === '+' || last === '-') && last === first) return true
  return last === '/' && (first === '/' || first === '*')
}

module.exports = function createState (options) {
  const state = {
    output: options.output ?? '',
    generator: options.generator ?? defaultGenerator,
    expressionsPrecedence: options.expressionsPrecedence ?? EXPRESSIONS_PRECEDENCE,
    indent: options.indent ?? '  ',
    lineEnd: options.lineEnd ?? '\n',
    indentLevel: options.startingIndentLevel ?? 0,
    quotes: options.quotes ?? 'auto',
    writeComments: Boolean(options.comments)
  }
  const append = options.output == null
    ? (code) => { state.output += code }
    : (code) => { state.output.write(code) }
  const track = options.sourceMap == null ? null : trackPositions(state, options.sourceMap)
  const write = track === null
    ? append
    : (code, node) => {
        append(code)
        track(code, node)
      }
  state.tight = false
  state.last = ''
  state.write = (code, node) => {
    if (code.length === 0) return write(code, node)
    if (state.tight && wouldJoin(state.last, code[0])) write(' ')
    state.tight = false
    state.last = code[code.length - 1]
    write(code, node)
  }
  return state
}
