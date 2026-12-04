const createState = require('./createState')

module.exports = function generate (tree, options) {
  const state = createState({ ...options })
  state.generator[tree.type](tree, state)
  return state.output
}
