const { Features, nextFeatures } = require('./features')

function normalizeRanges (ranges) {
  if (!ranges) return undefined
  if (ranges === true) return { start: true, end: true, range: true }
  return {
    start: ranges.start ?? false,
    end: ranges.end ?? false,
    range: ranges.range ?? false
  }
}

function normalizeOptions (rawOptions) {
  const { features = Features.None, next, ranges, ...restOptions } = rawOptions

  return {
    validateRegex: true,
    ...restOptions,
    ranges: normalizeRanges(ranges),
    features: next ? features | nextFeatures : features
  }
}

module.exports = {
  normalizeOptions
}
