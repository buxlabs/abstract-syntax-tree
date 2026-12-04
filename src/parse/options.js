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
  let { features, next, ranges, module, sourceType, globalReturn, ...restOptions } = {
    validateRegex: true,
    features: Features.None,
    ...rawOptions
  }

  if (next) {
    features |= nextFeatures
  }

  ranges = normalizeRanges(ranges)

  if (module && !sourceType) {
    sourceType = 'module'
  }

  if (globalReturn && (!sourceType || sourceType === 'script')) {
    sourceType = 'commonjs'
  }

  const options = {
    ...restOptions,
    ranges,
    features,
    sourceType
  }

  return options
}

module.exports = {
  normalizeOptions
}
