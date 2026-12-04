const generate = require('../generate')
const encodeNumber = require('./encodeNumber')

const FILE = 'UNKNOWN'
const DISTANCE_BETWEEN_SOURCES = 0

function isPosition (position) {
  return Boolean(position) && position.line > 0 && position.column >= 0
}

function encodeMappings (mappings) {
  let previous = { line: 1, column: 0, originalLine: 1, originalColumn: 0, nameIndex: 0 }
  let result = ''
  mappings.forEach((mapping, index) => {
    const newLines = mapping.line - previous.line
    if (newLines > 0) result += ';'.repeat(newLines)
    else if (index > 0) result += ','
    const numbers = [
      mapping.column - (newLines > 0 ? 0 : previous.column),
      DISTANCE_BETWEEN_SOURCES,
      mapping.originalLine - previous.originalLine,
      mapping.originalColumn - previous.originalColumn
    ]
    const named = mapping.nameIndex !== undefined
    if (named) numbers.push(mapping.nameIndex - previous.nameIndex)
    result += numbers.map(encodeNumber).join('')
    previous = { ...mapping, nameIndex: named ? mapping.nameIndex : previous.nameIndex }
  })
  return result
}

module.exports = function sourcemap (tree) {
  const names = new Map()
  const mappings = []
  const collector = {
    file: FILE,
    addMapping ({ generated, original, name }) {
      if (!isPosition(original)) return
      if (name != null && !names.has(name)) names.set(name, names.size)
      mappings.push({
        line: generated.line,
        column: generated.column,
        originalLine: original.line,
        originalColumn: original.column,
        nameIndex: names.get(name)
      })
    }
  }
  const source = generate(tree, { sourceMap: collector })
  const map = {
    version: 3,
    sources: mappings.length > 0 ? [FILE] : [],
    names: [...names.keys()],
    mappings: encodeMappings(mappings),
    file: FILE
  }
  return { source, map: JSON.stringify(map) }
}
