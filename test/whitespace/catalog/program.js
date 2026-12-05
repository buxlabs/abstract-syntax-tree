module.exports = {
  "an empty program": ["", { Program: { body: [], end: 0 } }],
  "a program of two statements": [
    "a ; b",
    {
      Program: { body: [{ before: 0 }, { before: 2 }], end: 3 },
      ExpressionStatement: [{ beforeSemicolon: 1 }, {}],
    },
  ],
  "a directive": ['"a" ;', { ExpressionStatement: { beforeSemicolon: 1 } }],
  "a directive without a semicolon": ['"a"', { ExpressionStatement: {} }],
}
