const lineTerminators = ['\n', '\r', '\u2028', '\u2029']

function Whitespace (node, state) {
  state.write(node.value)
}

function Comment (node, state) {
  if (node.kind === 'line') state.write(`//${node.value}`)
  else if (node.kind === 'hashbang') state.write(`#!${node.value}`)
  else state.write(`/*${node.value}*/`)
}

function endsItsLine (node) {
  return node !== undefined && node.type === 'Whitespace' && lineTerminators.includes(node.value[0])
}

function needsLineEnd (section, index) {
  const { type, kind } = section[index]
  if (type !== 'Comment' || kind === 'block') return false
  return !endsItsLine(section[index + 1])
}

function holdsLineEnd (section) {
  if (section == null) return false
  return section.some((node) => lineTerminators.some((terminator) => node.value.includes(terminator)))
}

function writeSection (state, section, isLast = false) {
  if (section == null || section.length === 0) {
    state.tight = true
    return
  }
  state.tight = false
  section.forEach((node, index) => {
    state.generator[node.type](node, state)
    const isEnd = isLast && index === section.length - 1
    if (!isEnd && needsLineEnd(section, index)) state.write(state.lineEnd)
  })
}

module.exports = { Whitespace, Comment, writeSection, holdsLineEnd }
