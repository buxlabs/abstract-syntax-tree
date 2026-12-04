const defaultGenerator = require('./generator')
const { EXPRESSIONS_PRECEDENCE } = require('./precedence')
const trackPositions = require('./trackPositions')

module.exports = function createState (options) {
  const state = {
    output: options.output ?? '',
    generator: options.generator ?? defaultGenerator,
    expressionsPrecedence: options.expressionsPrecedence ?? EXPRESSIONS_PRECEDENCE,
    indent: options.indent ?? '  ',
    lineEnd: options.lineEnd ?? '\n',
    indentLevel: options.startingIndentLevel ?? 0,
    writeComments: Boolean(options.comments)
  }
  const append = options.output == null
    ? (code) => { state.output += code }
    : (code) => { state.output.write(code) }
  if (options.sourceMap == null) {
    state.write = append
    return state
  }
  const track = trackPositions(state, options.sourceMap)
  state.write = (code, node) => {
    append(code)
    track(code, node)
  }
  return state
}
