module.exports = {
  "an array pattern": [
    "[ a , , b = 1 , ... c ] = d",
    {
      AssignmentExpression: { beforeOperator: 11, beforeRight: 12 },
      ArrayPattern: {
        elements: [
          { before: 1, after: 2 },
          { before: 3, after: "" },
          { before: 4, after: 7 },
          { before: 8 },
        ],
        beforeClose: 10,
      },
      AssignmentPattern: { beforeOperator: 5, beforeRight: 6 },
      RestElement: { beforeArgument: 9 },
    },
  ],
  "an object pattern": [
    "( { a , b : c , d = 1 , ... e } = f )",
    {
      ParenthesizedExpression: { beforeExpression: 1, beforeClose: 17 },
      AssignmentExpression: { beforeOperator: 15, beforeRight: 16 },
      ObjectPattern: {
        properties: [
          { before: 2, after: 3 },
          { before: 4, after: 7 },
          { before: 8, after: 11 },
          { before: 12 },
        ],
        beforeClose: 14,
      },
      Property: [{}, { beforeColon: 5, beforeValue: 6 }, {}],
      AssignmentPattern: { beforeOperator: 9, beforeRight: 10 },
      RestElement: { beforeArgument: 13 },
    },
  ],
  "a declared object pattern with a comma after its last property": [
    "const { a , } = b",
    {
      VariableDeclaration: { declarations: [{ before: 1 }] },
      VariableDeclarator: { beforeOperator: 5, beforeInit: 6 },
      ObjectPattern: { properties: [{ before: 2, after: 3 }], beforeClose: 4 },
      Property: {},
    },
  ],
  "a declared array pattern": [
    "let [ a , [ b ] ] = c ;",
    {
      VariableDeclaration: { declarations: [{ before: 1 }], beforeSemicolon: 10 },
      VariableDeclarator: { beforeOperator: 8, beforeInit: 9 },
      ArrayPattern: [
        { elements: [{ before: 2, after: 3 }, { before: 4 }], beforeClose: 7 },
        { elements: [{ before: 5 }], beforeClose: 6 },
      ],
    },
  ],
  "patterns as function parameters": [
    "function a ( [ b ] , { c } ) { }",
    {
      FunctionDeclaration: {
        beforeId: 1,
        beforeOpen: 2,
        params: [{ before: 3, after: 6 }, { before: 7 }],
        beforeClose: 10,
        beforeBody: 11,
      },
      ArrayPattern: { elements: [{ before: 4 }], beforeClose: 5 },
      ObjectPattern: { properties: [{ before: 8 }], beforeClose: 9 },
      Property: {},
      BlockStatement: { body: [], beforeClose: 12 },
    },
  ],
  "patterns as arrow function parameters": [
    "( [ a ] , { b } ) [sameLine] => c",
    {
      ArrowFunctionExpression: {
        params: [{ before: 1, after: 4 }, { before: 5 }],
        beforeClose: 8,
        beforeArrow: 9,
        beforeBody: 10,
      },
      ArrayPattern: { elements: [{ before: 2 }], beforeClose: 3 },
      ObjectPattern: { properties: [{ before: 6 }], beforeClose: 7 },
      Property: {},
    },
  ],
  "a default and a rest as arrow function parameters": [
    "( a = 1 , ... b ) [sameLine] => c",
    {
      ArrowFunctionExpression: {
        params: [{ before: 1, after: 4 }, { before: 5 }],
        beforeClose: 7,
        beforeArrow: 8,
        beforeBody: 9,
      },
      AssignmentPattern: { beforeOperator: 2, beforeRight: 3 },
      RestElement: { beforeArgument: 6 },
    },
  ],
  "a pattern as a catch parameter": [
    "try { } catch ( { a } ) { }",
    {
      TryStatement: { beforeBlock: 1, beforeHandler: 3 },
      CatchClause: { beforeOpen: 4, beforeParam: 5, beforeClose: 8, beforeBody: 9 },
      ObjectPattern: { properties: [{ before: 6 }], beforeClose: 7 },
      Property: {},
      BlockStatement: [
        { body: [], beforeClose: 2 },
        { body: [], beforeClose: 10 },
      ],
    },
  ],
  "a pattern as a for of target": [
    "for ( [ a ] of b ) ;",
    {
      ForOfStatement: {
        beforeOpen: 1,
        beforeLeft: 2,
        beforeOperator: 5,
        beforeRight: 6,
        beforeClose: 7,
        beforeBody: 8,
      },
      ArrayPattern: { elements: [{ before: 3 }], beforeClose: 4 },
    },
  ],
}
