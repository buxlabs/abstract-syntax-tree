module.exports = function iife (body) {
  body = Array.isArray(body) ? body : [body].filter(Boolean)
  return {
    type: 'ExpressionStatement',
    expression: {
      type: 'CallExpression',
      callee: {
        type: 'FunctionExpression',
        id: null,
        params: [],
        body: {
          type: 'BlockStatement',
          body
        },
        async: false,
        generator: false
      },
      arguments: []
    }
  }
}
