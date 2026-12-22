const lineTerminator = /[\n\r\u2028\u2029]/g

function endOfLine (source, from, end) {
  lineTerminator.lastIndex = from
  const match = lineTerminator.exec(source)
  return match === null || match.index > end ? end : match.index
}

function startsComment (source, index) {
  if (source[index] !== '/') return false
  return source[index + 1] === '/' || source[index + 1] === '*'
}

function endOfWhitespace (source, from, end) {
  let index = from + 1
  while (index < end && !startsComment(source, index)) index++
  return index
}

function readSpacing (source, start, end, position) {
  const nodes = []
  let index = start
  while (index < end) {
    if (index === 0 && source.startsWith('#!')) {
      const stop = endOfLine(source, index, end)
      nodes.push(position({ type: 'Comment', kind: 'hashbang', value: source.slice(index + 2, stop) }, index, stop))
      index = stop
    } else if (source.startsWith('//', index)) {
      const stop = endOfLine(source, index, end)
      nodes.push(position({ type: 'Comment', kind: 'line', value: source.slice(index + 2, stop) }, index, stop))
      index = stop
    } else if (source.startsWith('/*', index)) {
      const stop = source.indexOf('*/', index + 2) + 2
      nodes.push(position({ type: 'Comment', kind: 'block', value: source.slice(index + 2, stop - 2) }, index, stop))
      index = stop
    } else {
      const stop = endOfWhitespace(source, index, end)
      nodes.push(position({ type: 'Whitespace', value: source.slice(index, stop) }, index, stop))
      index = stop
    }
  }
  return nodes
}

module.exports = { readSpacing }
