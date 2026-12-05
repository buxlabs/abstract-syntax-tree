class Whitespace {
  constructor (param) {
    this.type = 'Whitespace'
    const options = typeof param === 'string' ? { value: param } : param
    Object.assign(this, options)
  }
}

module.exports = Whitespace
