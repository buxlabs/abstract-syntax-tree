const { VisitorKeys } = require('../traverse/estraverse')

const entries = Object.entries(VisitorKeys).map(([type, keys]) => [
  type,
  type.startsWith('JSX') ? undefined : keys
])

module.exports = Object.fromEntries(entries)
