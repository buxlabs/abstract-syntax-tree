class Comment {
  constructor (param) {
    this.type = 'Comment'
    const options = typeof param === 'string' ? { kind: 'block', value: param } : param
    Object.assign(this, options)
  }
}

module.exports = Comment
