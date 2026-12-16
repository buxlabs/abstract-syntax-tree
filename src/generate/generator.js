const statements = require('./statements')
const { writeDeclarations, ...declarations } = require('./declarations')
const modules = require('./modules')
const expressions = require('./expressions')
const { writeAttributeValue, ...jsx } = require('./jsx')
const spaced = require('./spacing/layouts')
const { writers: typescript } = require('./typescript')
const { Whitespace, Comment } = require('./spacing/sections')

const plain = {
  ...statements,
  ...declarations,
  ...modules,
  ...expressions,
  ...jsx,
  ...typescript
}

function withSpacing (type) {
  const writePlain = plain[type]
  const writeSpaced = spaced[type]
  if (writeSpaced === undefined || type === 'Identifier') return writePlain
  return function (node, state) {
    if (node.spacing !== undefined) writeSpaced.call(this, node, state)
    else if (writePlain !== undefined) writePlain.call(this, node, state)
    else writeSpaced({ ...node, spacing: {} }, state)
  }
}

const types = [...new Set([...Object.keys(plain), ...Object.keys(spaced)])]

module.exports = {
  ...Object.fromEntries(types.map((type) => [type, withSpacing(type)])),
  SpacedIdentifier: spaced.Identifier,
  Whitespace,
  Comment
}
