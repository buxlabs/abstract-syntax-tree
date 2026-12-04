const statements = require('./statements')
const { writeDeclarations, ...declarations } = require('./declarations')
const modules = require('./modules')
const expressions = require('./expressions')
const jsx = require('./jsx')

module.exports = {
  ...statements,
  ...declarations,
  ...modules,
  ...expressions,
  ...jsx
}
