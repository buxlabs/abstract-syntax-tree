const quotes = { single: "'", double: '"' }

function requote (text, quote) {
  const written = text[0]
  if (written === quote) return text
  const content = text.slice(1, -1).replace(/\\[\s\S]|['"]/g, (match) => {
    if (match === `\\${written}`) return written
    return match === quote ? `\\${quote}` : match
  })
  return quote + content + quote
}

function quoteString (state, node) {
  const text = node.raw ?? JSON.stringify(node.value)
  const quote = quotes[state.quotes]
  return quote === undefined ? text : requote(text, quote)
}

module.exports = { quoteString }
