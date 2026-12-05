function lineStartsOf (source) {
  const starts = [0]
  for (let index = 0; index < source.length; index++) {
    const code = source.charCodeAt(index)
    if (code === 13) {
      if (source.charCodeAt(index + 1) === 10) index++
      starts.push(index + 1)
    } else if (code === 10 || code === 0x2028 || code === 0x2029) {
      starts.push(index + 1)
    }
  }
  return starts
}

function createLocator (source) {
  let starts = null
  return function locate (offset) {
    starts ??= lineStartsOf(source)
    let low = 0
    let high = starts.length - 1
    while (low < high) {
      const middle = (low + high + 1) >> 1
      if (starts[middle] <= offset) low = middle
      else high = middle - 1
    }
    return { line: low + 1, column: offset - starts[low] }
  }
}

function createPositioner (source, options) {
  const { ranges } = options
  const locate = createLocator(source)
  return function position (node, start, end) {
    if (ranges?.start) node.start = start
    if (ranges?.end) node.end = end
    if (ranges?.range) node.range = [start, end]
    if (options.loc) node.loc = { start: locate(start), end: locate(end) }
    return node
  }
}

function createCleaner (options) {
  const { ranges } = options
  const dropped = ['start', 'end', 'range'].filter((key) => !ranges?.[key])
  return function clean (node) {
    for (const key of dropped) delete node[key]
  }
}

module.exports = { createPositioner, createCleaner }
