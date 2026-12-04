function advance (state, code) {
  let lineStart = 0
  for (let at = code.indexOf('\n'); at >= 0; at = code.indexOf('\n', lineStart)) {
    state.line++
    state.column = 0
    lineStart = at + 1
  }
  state.column += code.length - lineStart
}

module.exports = function trackPositions (state, sourceMap) {
  const source = sourceMap.file || sourceMap._file
  state.line = 1
  state.column = 0
  return (code, node) => {
    if (node?.loc != null) {
      const generated = { line: state.line, column: state.column }
      sourceMap.addMapping({ original: node.loc.start, generated, name: node.name, source })
    }
    advance(state, code)
  }
}
