const block = (beforeClose) => ({ body: [], beforeClose })
const method = (beforeClose) => ({ params: [], beforeClose, beforeBody: beforeClose + 1 })
const operation = { beforeOperator: 1, beforeRight: 2 }

module.exports = {
  "an array": [
    "[ a , , ... b , ]",
    {
      ArrayExpression: {
        elements: [
          { before: 1, after: 2 },
          { before: 3, after: "" },
          { before: 4, after: 6 },
        ],
        beforeClose: 7,
      },
      SpreadElement: { beforeArgument: 5 },
    },
  ],
  "an array without a comma after its last element": [
    "[ a , b ]",
    { ArrayExpression: { elements: [{ before: 1, after: 2 }, { before: 3 }], beforeClose: 4 } },
  ],
  "an array of holes": [
    "[ , , ]",
    {
      ArrayExpression: {
        elements: [
          { before: 1, after: "" },
          { before: 2, after: "" },
        ],
        beforeClose: 3,
      },
    },
  ],
  "an empty array": ["[ ]", { ArrayExpression: { elements: [], beforeClose: 1 } }],
  "an object": [
    "( { a : b , c , [ d ] : e , ... f , } )",
    {
      ParenthesizedExpression: { beforeExpression: 1, beforeClose: 18 },
      ObjectExpression: {
        properties: [
          { before: 2, after: 5 },
          { before: 6, after: 7 },
          { before: 8, after: 13 },
          { before: 14, after: 16 },
        ],
        beforeClose: 17,
      },
      Property: [
        { beforeColon: 3, beforeValue: 4 },
        {},
        { beforeKey: 9, beforeKeyClose: 10, beforeColon: 11, beforeValue: 12 },
      ],
      SpreadElement: { beforeArgument: 15 },
    },
  ],
  "an object with methods": [
    "( { a ( ) { } , get b ( ) { } , async [sameLine] * c ( ) { } } )",
    {
      ParenthesizedExpression: { beforeExpression: 1, beforeClose: 23 },
      ObjectExpression: {
        properties: [{ before: 2, after: 7 }, { before: 8, after: 14 }, { before: 15 }],
        beforeClose: 22,
      },
      Property: [
        { beforeValue: 3 },
        { beforeKey: 9, beforeValue: 10 },
        { beforeStar: 16, beforeKey: 17, beforeValue: 18 },
      ],
      FunctionExpression: [method(4), method(11), method(19)],
      BlockStatement: [block(6), block(13), block(21)],
    },
  ],
  "an object with keys of every kind": [
    '( { "a" : 1 , 2 : 3 , async : 4 , get : 5 } )',
    {
      ParenthesizedExpression: { beforeExpression: 1, beforeClose: 18 },
      ObjectExpression: {
        properties: [
          { before: 2, after: 5 },
          { before: 6, after: 9 },
          { before: 10, after: 13 },
          { before: 14 },
        ],
        beforeClose: 17,
      },
      Property: [
        { beforeColon: 3, beforeValue: 4 },
        { beforeColon: 7, beforeValue: 8 },
        { beforeColon: 11, beforeValue: 12 },
        { beforeColon: 15, beforeValue: 16 },
      ],
    },
  ],
  "an empty object": [
    "( { } )",
    {
      ParenthesizedExpression: { beforeExpression: 1, beforeClose: 3 },
      ObjectExpression: { properties: [], beforeClose: 2 },
    },
  ],
  "a sequence": [
    "a , b , c",
    {
      SequenceExpression: {
        expressions: [{ before: "", after: 1 }, { before: 2, after: 3 }, { before: 4 }],
      },
    },
  ],
  "a word unary operator": ["typeof a", { UnaryExpression: { beforeArgument: 1 } }],
  "a sign unary operator": ["! a", { UnaryExpression: { beforeArgument: 1 } }],
  "a void and a delete": [
    "void delete a . b",
    {
      UnaryExpression: [{ beforeArgument: 1 }, { beforeArgument: 2 }],
      MemberExpression: { beforeDot: 3, beforeProperty: 4 },
    },
  ],
  "two minus signs": [
    "- [required] - a",
    { UnaryExpression: [{ beforeArgument: 1 }, { beforeArgument: 2 }] },
  ],
  "a prefix update": ["++ a", { UpdateExpression: { beforeArgument: 1 } }],
  "a postfix update": ["a [sameLine] --", { UpdateExpression: { beforeOperator: 1 } }],
  "a binary operator": ["a + b", { BinaryExpression: operation }],
  "a plus before a plus sign": [
    "a + [required] + b",
    { BinaryExpression: operation, UnaryExpression: { beforeArgument: 3 } },
  ],
  "an exponent": ["a ** b", { BinaryExpression: operation }],
  "an in operator": ["a in b", { BinaryExpression: operation }],
  "an instanceof operator": ["a instanceof b", { BinaryExpression: operation }],
  "a division by a regular expression": ["a / [required] /b/", { BinaryExpression: operation }],
  "binary operators in a row": [
    "a + b * c",
    { BinaryExpression: [operation, { beforeOperator: 3, beforeRight: 4 }] },
  ],
  "a logical operator": ["a && b", { LogicalExpression: operation }],
  "a nullish operator": ["a ?? b", { LogicalExpression: operation }],
  "an assignment": ["a = b", { AssignmentExpression: operation }],
  "a compound assignment": ["a ||= b", { AssignmentExpression: operation }],
  "a conditional": [
    "a ? b : c",
    {
      ConditionalExpression: {
        beforeQuestion: 1,
        beforeConsequent: 2,
        beforeColon: 3,
        beforeAlternate: 4,
      },
    },
  ],
  "a call": [
    "a ( b , ... c , )",
    {
      CallExpression: {
        beforeOpen: 1,
        arguments: [
          { before: 2, after: 3 },
          { before: 4, after: 6 },
        ],
        beforeClose: 7,
      },
      SpreadElement: { beforeArgument: 5 },
    },
  ],
  "a call without arguments": [
    "a ( )",
    { CallExpression: { beforeOpen: 1, arguments: [], beforeClose: 2 } },
  ],
  "an optional call": [
    "a ?. ( b )",
    {
      CallExpression: {
        beforeOptional: 1,
        beforeOpen: 2,
        arguments: [{ before: 3 }],
        beforeClose: 4,
      },
    },
  ],
  "a new without arguments": ["new A", { NewExpression: { beforeCallee: 1 } }],
  "a new with arguments": [
    "new A ( b )",
    {
      NewExpression: {
        beforeCallee: 1,
        beforeOpen: 2,
        arguments: [{ before: 3 }],
        beforeClose: 4,
      },
    },
  ],
  "a member": ["a . b", { MemberExpression: { beforeDot: 1, beforeProperty: 2 } }],
  "a computed member": [
    "a [ b ]",
    { MemberExpression: { beforeOpen: 1, beforeProperty: 2, beforeClose: 3 } },
  ],
  "an optional member": ["a ?. b", { MemberExpression: { beforeOptional: 1, beforeProperty: 2 } }],
  "an optional computed member": [
    "a ?. [ b ]",
    {
      MemberExpression: {
        beforeOptional: 1,
        beforeOpen: 2,
        beforeProperty: 3,
        beforeClose: 4,
      },
    },
  ],
  "a member of a number": [
    "1 [required] . a",
    { MemberExpression: { beforeDot: 1, beforeProperty: 2 } },
  ],
  "a chain of members and calls": [
    "a . b ( ) . c",
    {
      MemberExpression: [
        { beforeDot: 5, beforeProperty: 6 },
        { beforeDot: 1, beforeProperty: 2 },
      ],
      CallExpression: { beforeOpen: 3, arguments: [], beforeClose: 4 },
    },
  ],
  "parentheses": ["( a )", { ParenthesizedExpression: { beforeExpression: 1, beforeClose: 2 } }],
  "parentheses in parentheses": [
    "( ( a ) )",
    {
      ParenthesizedExpression: [
        { beforeExpression: 1, beforeClose: 4 },
        { beforeExpression: 2, beforeClose: 3 },
      ],
    },
  ],
  "an assignment to a target in parentheses": [
    "( a ) = b",
    {
      AssignmentExpression: { beforeOperator: 3, beforeRight: 4 },
      ParenthesizedExpression: { beforeExpression: 1, beforeClose: 2 },
    },
  ],
  "a tagged template": ["a `b`", { TaggedTemplateExpression: { beforeQuasi: 1 } }],
}
