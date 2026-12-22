const { normalizeOptions } = require('./options')
const { parseSource } = require('./parseSource')
const { attachSpacing } = require('./spacing')

function parseWithSpacing (source, options) {
  const requested = normalizeOptions(options)
  const tokens = []
  const tree = parseSource(source, { ...options, raw: true, preserveParens: true, ranges: true }, tokens)
  return attachSpacing(tree, source, tokens, requested)
}

module.exports = function parse (source, options) {
  const parsed = { ...options, lexical: options?.lexical ?? true }
  return parsed.whitespace ? parseWithSpacing(source, parsed) : parseSource(source, parsed)
}
