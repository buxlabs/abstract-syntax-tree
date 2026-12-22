const { normalizeOptions } = require('./options')
const { parseSource } = require('./parseSource')
const { pushToken } = require('./Parser')
const { attachSpacing } = require('./spacing')

function listenerOf (listener, push, options) {
  return Array.isArray(listener) ? push(listener, options) : listener
}

function parseWithSpacing (source, options) {
  const requested = normalizeOptions(options)
  const onToken = listenerOf(options.onToken, pushToken, requested)
  const tokens = []
  const tree = parseSource(source, {
    ...options,
    raw: true,
    preserveParens: true,
    ranges: true,
    onToken: (type, start, end, location) => {
      tokens.push({ start, end })
      if (onToken) onToken(type, start, end, location)
    }
  })
  return attachSpacing(tree, source, tokens, requested)
}

module.exports = function parse (source, options) {
  const parsed = { ...options, lexical: options?.lexical ?? true }
  return parsed.whitespace ? parseWithSpacing(source, parsed) : parseSource(source, parsed)
}
