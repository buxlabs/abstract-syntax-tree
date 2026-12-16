const state = require('./state')
const types = require('./types')
const expressions = require('./expressions')
const declarations = require('./declarations')

function install (javascript) {
  state.javascript = javascript
}

module.exports = {
  install,
  ...state,
  ...types,
  ...expressions,
  ...declarations
}
