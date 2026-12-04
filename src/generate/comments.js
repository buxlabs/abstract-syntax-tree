const { writeNode } = require('./write')

function writeComment (state, comment, indent) {
  state.write(indent)
  if (comment.type.startsWith('L')) {
    state.write(`// ${comment.value.trim()}\n`)
    return
  }
  const lines = comment.value.split('\n').map((line) => line.trim())
  state.write(`/*${lines.join(state.lineEnd + indent)}*/${state.lineEnd}`)
}

function writeComments (state, comments, indent) {
  if (!state.writeComments || comments == null) return
  for (const comment of comments) writeComment(state, comment, indent)
}

function writeLines (state, statements, indent) {
  for (const statement of statements) {
    writeComments(state, statement.comments, indent)
    state.write(indent)
    writeNode(state, statement)
    state.write(state.lineEnd)
  }
}

module.exports = { writeComments, writeLines }
