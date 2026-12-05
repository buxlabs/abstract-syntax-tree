module.exports = {
  "a variable declaration": [
    "var a = 1 , b ;",
    {
      VariableDeclaration: {
        declarations: [{ before: 1, after: 4 }, { before: 5 }],
        beforeSemicolon: 6,
      },
      VariableDeclarator: [{ beforeOperator: 2, beforeInit: 3 }, {}],
    },
  ],
  "a let declaration without a semicolon": [
    "let a",
    { VariableDeclaration: { declarations: [{ before: 1 }] }, VariableDeclarator: {} },
  ],
  "a const declaration": [
    "const a = 1 ;",
    {
      VariableDeclaration: { declarations: [{ before: 1 }], beforeSemicolon: 4 },
      VariableDeclarator: { beforeOperator: 2, beforeInit: 3 },
    },
  ],
  "a using declaration": [
    "{ using [sameLine] a = b ; }",
    {
      BlockStatement: { body: [{ before: 1 }], beforeClose: 6 },
      VariableDeclaration: { declarations: [{ before: 2 }], beforeSemicolon: 5 },
      VariableDeclarator: { beforeOperator: 3, beforeInit: 4 },
    },
  ],
  "an await using declaration": [
    "await [sameLine] using [sameLine] a = b ;",
    {
      VariableDeclaration: { beforeUsing: 1, declarations: [{ before: 2 }], beforeSemicolon: 5 },
      VariableDeclarator: { beforeOperator: 3, beforeInit: 4 },
    },
  ],
}
