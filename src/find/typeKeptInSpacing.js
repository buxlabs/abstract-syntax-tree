const TYPES_KEPT_IN_SPACING = ['Comment', 'Whitespace']
const SELECTOR = /^(Comment|Whitespace)(\[[^\]]*\])*$/

module.exports = function typeKeptInSpacing (selector) {
  if (typeof selector === 'string') return selector.match(SELECTOR)?.[1]
  return TYPES_KEPT_IN_SPACING.find((type) => selector?.type === type)
}
