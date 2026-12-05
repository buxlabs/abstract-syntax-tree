const block = (beforeClose) => ({ body: [], beforeClose })

module.exports = {
  "a function declaration": [
    "function a ( b , c ) { }",
    {
      FunctionDeclaration: {
        beforeId: 1,
        beforeOpen: 2,
        params: [{ before: 3, after: 4 }, { before: 5 }],
        beforeClose: 6,
        beforeBody: 7,
      },
      BlockStatement: block(8),
    },
  ],
  "a function with a comma after its last parameter": [
    "function a ( b , ) { }",
    {
      FunctionDeclaration: {
        beforeId: 1,
        beforeOpen: 2,
        params: [{ before: 3, after: 4 }],
        beforeClose: 5,
        beforeBody: 6,
      },
      BlockStatement: block(7),
    },
  ],
  "an async generator function": [
    "async [sameLine] function * a ( ) { }",
    {
      FunctionDeclaration: {
        beforeFunction: 1,
        beforeStar: 2,
        beforeId: 3,
        beforeOpen: 4,
        params: [],
        beforeClose: 5,
        beforeBody: 6,
      },
      BlockStatement: block(7),
    },
  ],
  "a function expression without a name": [
    "a = function ( ) { }",
    {
      AssignmentExpression: { beforeOperator: 1, beforeRight: 2 },
      FunctionExpression: { beforeOpen: 3, params: [], beforeClose: 4, beforeBody: 5 },
      BlockStatement: block(6),
    },
  ],
  "a named async function expression": [
    "a = async [sameLine] function b ( ) { }",
    {
      AssignmentExpression: { beforeOperator: 1, beforeRight: 2 },
      FunctionExpression: {
        beforeFunction: 3,
        beforeId: 4,
        beforeOpen: 5,
        params: [],
        beforeClose: 6,
        beforeBody: 7,
      },
      BlockStatement: block(8),
    },
  ],
  "a function with a default and a rest parameter": [
    "function a ( b = 1 , ... c ) { }",
    {
      FunctionDeclaration: {
        beforeId: 1,
        beforeOpen: 2,
        params: [{ before: 3, after: 6 }, { before: 7 }],
        beforeClose: 9,
        beforeBody: 10,
      },
      AssignmentPattern: { beforeOperator: 4, beforeRight: 5 },
      RestElement: { beforeArgument: 8 },
      BlockStatement: block(11),
    },
  ],
  "a function with statements": [
    "function a ( ) { b ; c }",
    {
      FunctionDeclaration: { beforeId: 1, beforeOpen: 2, params: [], beforeClose: 3, beforeBody: 4 },
      BlockStatement: { body: [{ before: 5 }, { before: 7 }], beforeClose: 8 },
      ExpressionStatement: [{ beforeSemicolon: 6 }, {}],
    },
  ],
  "an arrow function with a bare parameter": [
    "a [sameLine] => b",
    { ArrowFunctionExpression: { params: [{ before: "" }], beforeArrow: 1, beforeBody: 2 } },
  ],
  "an arrow function with parameters": [
    "( a , b ) [sameLine] => { }",
    {
      ArrowFunctionExpression: {
        params: [{ before: 1, after: 2 }, { before: 3 }],
        beforeClose: 4,
        beforeArrow: 5,
        beforeBody: 6,
      },
      BlockStatement: block(7),
    },
  ],
  "an arrow function with a comma after its last parameter": [
    "( a , ) [sameLine] => b",
    {
      ArrowFunctionExpression: {
        params: [{ before: 1, after: 2 }],
        beforeClose: 3,
        beforeArrow: 4,
        beforeBody: 5,
      },
    },
  ],
  "an arrow function without parameters": [
    "( ) [sameLine] => a",
    { ArrowFunctionExpression: { params: [], beforeClose: 1, beforeArrow: 2, beforeBody: 3 } },
  ],
  "an async arrow function with a bare parameter": [
    "async [sameLine] a [sameLine] => b",
    { ArrowFunctionExpression: { params: [{ before: 1 }], beforeArrow: 2, beforeBody: 3 } },
  ],
  "an async arrow function with parameters": [
    "async [sameLine] ( a ) [sameLine] => b",
    {
      ArrowFunctionExpression: {
        beforeOpen: 1,
        params: [{ before: 2 }],
        beforeClose: 3,
        beforeArrow: 4,
        beforeBody: 5,
      },
    },
  ],
  "an async arrow function without parameters": [
    "async [sameLine] ( ) [sameLine] => a",
    {
      ArrowFunctionExpression: {
        beforeOpen: 1,
        params: [],
        beforeClose: 2,
        beforeArrow: 3,
        beforeBody: 4,
      },
    },
  ],
  "an arrow function that returns an object": [
    "( ) [sameLine] => ( { } )",
    {
      ArrowFunctionExpression: { params: [], beforeClose: 1, beforeArrow: 2, beforeBody: 3 },
      ParenthesizedExpression: { beforeExpression: 4, beforeClose: 6 },
      ObjectExpression: { properties: [], beforeClose: 5 },
    },
  ],
  "yield expressions": [
    "function * a ( ) { yield [sameLine] * b ; yield [sameLine] c ; yield }",
    {
      FunctionDeclaration: {
        beforeStar: 1,
        beforeId: 2,
        beforeOpen: 3,
        params: [],
        beforeClose: 4,
        beforeBody: 5,
      },
      BlockStatement: { body: [{ before: 6 }, { before: 10 }, { before: 13 }], beforeClose: 14 },
      YieldExpression: [{ beforeStar: 7, beforeArgument: 8 }, { beforeArgument: 11 }, {}],
      ExpressionStatement: [{ beforeSemicolon: 9 }, { beforeSemicolon: 12 }, {}],
    },
  ],
  "an await expression": ["await a", { AwaitExpression: { beforeArgument: 1 } }],
  "the target of new": [
    "function a ( ) { new . target }",
    {
      FunctionDeclaration: { beforeId: 1, beforeOpen: 2, params: [], beforeClose: 3, beforeBody: 4 },
      BlockStatement: { body: [{ before: 5 }], beforeClose: 8 },
      MetaProperty: { beforeDot: 6, beforeProperty: 7 },
    },
  ],
}
