const { PropertyKind } = require('./constants')
const { Errors, ParseError } = require('./errors')

class PrivateScope {
  refs = Object.create(null)

  privateIdentifiers = new Map()

  constructor (parser, parent) {
    this.parser = parser
    this.parent = parent
  }

  addPrivateIdentifier (name, kind) {
    const { privateIdentifiers } = this
    let focusKind = kind & (PropertyKind.Static | PropertyKind.GetSet)
    if (!(focusKind & PropertyKind.GetSet)) focusKind |= PropertyKind.GetSet
    const value = privateIdentifiers.get(name)

    if (
      this.hasPrivateIdentifier(name) &&
      ((value & PropertyKind.Static) !== (focusKind & PropertyKind.Static) || value & focusKind & PropertyKind.GetSet)
    ) {
      this.parser.report(Errors.DuplicatePrivateIdentifier, name)
    }

    privateIdentifiers.set(name, this.hasPrivateIdentifier(name) ? value | focusKind : focusKind)
  }

  addPrivateIdentifierRef (name) {
    this.refs[name] ??= []
    this.refs[name].push(this.parser.tokenStart)
  }

  validatePrivateIdentifierRefs () {
    for (const name in this.refs) {
      if (this.hasPrivateIdentifier(name)) continue
      if (this.parent) {
        (this.parent.refs[name] ??= []).push(...this.refs[name])
      } else {
        const { index, line, column } = this.refs[name][0]
        throw new ParseError(
          { index, line, column },
          { index: index + name.length, line, column: column + name.length },
          Errors.InvalidPrivateIdentifier,
          name
        )
      }
    }
  }

  hasPrivateIdentifier (name) {
    return this.privateIdentifiers.has(name)
  }
}

module.exports = {
  PrivateScope
}
