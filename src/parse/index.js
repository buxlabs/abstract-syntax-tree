const { parseSource } = require('./parseSource')

module.exports = function parse (source, options) {
  return parseSource(source, { ...options, lexical: options?.lexical ?? true, sourceType: 'module' })
}
