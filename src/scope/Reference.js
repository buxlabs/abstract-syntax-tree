module.exports = class Reference {
  constructor (identifier, scope, parent, { read = true, write = false, space = 'value' } = {}) {
    this.identifier = identifier
    this.scope = scope
    this.parent = parent
    this.binding = null
    this.read = read
    this.write = write
    this.space = space
  }

  get name () {
    return this.identifier.name
  }

  get resolved () {
    return this.binding !== null
  }
}
