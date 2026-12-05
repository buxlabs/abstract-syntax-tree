const block = (beforeClose) => ({ body: [], beforeClose })
const method = (beforeClose) => ({ params: [], beforeClose, beforeBody: beforeClose + 1 })

module.exports = {
  "a class declaration": [
    "class A extends B { }",
    {
      ClassDeclaration: { beforeId: 1, beforeExtends: 2, beforeSuperClass: 3, beforeBody: 4 },
      ClassBody: block(5),
    },
  ],
  "a class expression without a name": [
    "a = class { }",
    {
      AssignmentExpression: { beforeOperator: 1, beforeRight: 2 },
      ClassExpression: { beforeBody: 3 },
      ClassBody: block(4),
    },
  ],
  "a class expression that extends": [
    "a = class extends B { }",
    {
      AssignmentExpression: { beforeOperator: 1, beforeRight: 2 },
      ClassExpression: { beforeExtends: 3, beforeSuperClass: 4, beforeBody: 5 },
      ClassBody: block(6),
    },
  ],
  "a method": [
    "class A { a ( b ) { } }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: { body: [{ before: 3 }], beforeClose: 9 },
      MethodDefinition: { beforeValue: 4 },
      FunctionExpression: { params: [{ before: 5 }], beforeClose: 6, beforeBody: 7 },
      BlockStatement: block(8),
    },
  ],
  "a static async generator method": [
    "class A { static async [sameLine] * a ( ) { } }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: { body: [{ before: 3 }], beforeClose: 11 },
      MethodDefinition: { beforeAsync: 4, beforeStar: 5, beforeKey: 6, beforeValue: 7 },
      FunctionExpression: method(8),
      BlockStatement: block(10),
    },
  ],
  "a getter and a computed setter": [
    "class A { get a ( ) { } set [ b ] ( c ) { } }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: { body: [{ before: 3 }, { before: 9 }], beforeClose: 18 },
      MethodDefinition: [
        { beforeKey: 4, beforeValue: 5 },
        { beforeKeyOpen: 10, beforeKey: 11, beforeKeyClose: 12, beforeValue: 13 },
      ],
      FunctionExpression: [method(6), { params: [{ before: 14 }], beforeClose: 15, beforeBody: 16 }],
      BlockStatement: [block(8), block(17)],
    },
  ],
  "a static getter": [
    "class A { static get a ( ) { } }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: { body: [{ before: 3 }], beforeClose: 10 },
      MethodDefinition: { beforeKind: 4, beforeKey: 5, beforeValue: 6 },
      FunctionExpression: method(7),
      BlockStatement: block(9),
    },
  ],
  "a constructor and a private method": [
    "class A { constructor ( ) { } #a ( ) { } }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: { body: [{ before: 3 }, { before: 8 }], beforeClose: 13 },
      MethodDefinition: [{ beforeValue: 4 }, { beforeValue: 9 }],
      FunctionExpression: [method(5), method(10)],
      BlockStatement: [block(7), block(12)],
    },
  ],
  "a computed method": [
    "class A { [ a ] ( ) { } }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: { body: [{ before: 3 }], beforeClose: 10 },
      MethodDefinition: { beforeKey: 4, beforeKeyClose: 5, beforeValue: 6 },
      FunctionExpression: method(7),
      BlockStatement: block(9),
    },
  ],
  "class fields": [
    "class A { a = 1 ; static b ; #c ; [ d ] = 2 }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: {
        body: [{ before: 3 }, { before: 7 }, { before: 10 }, { before: 12 }],
        beforeClose: 17,
      },
      PropertyDefinition: [
        { beforeOperator: 4, beforeValue: 5, beforeSemicolon: 6 },
        { beforeKey: 8, beforeSemicolon: 9 },
        { beforeSemicolon: 11 },
        { beforeKey: 13, beforeKeyClose: 14, beforeOperator: 15, beforeValue: 16 },
      ],
    },
  ],
  "accessor fields": [
    "class A { accessor [sameLine] a = 1 ; static accessor [sameLine] b }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: { body: [{ before: 3 }, { before: 8 }], beforeClose: 11 },
      AccessorProperty: [
        { beforeKey: 4, beforeOperator: 5, beforeValue: 6, beforeSemicolon: 7 },
        { beforeAccessor: 9, beforeKey: 10 },
      ],
    },
  ],
  "a static block": [
    "class A { static { a } }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: { body: [{ before: 3 }], beforeClose: 7 },
      StaticBlock: { beforeOpen: 4, body: [{ before: 5 }], beforeClose: 6 },
    },
  ],
  "semicolons between class members": [
    "class A { ; ; a ( ) { } ; }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: {
        body: [{ beforeSemicolons: [3, 4], before: 5 }],
        beforeSemicolons: [10],
        beforeClose: 11,
      },
      MethodDefinition: { beforeValue: 6 },
      FunctionExpression: method(7),
      BlockStatement: block(9),
    },
  ],
  "a class with only semicolons": [
    "class A { ; }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: { body: [], beforeSemicolons: [3], beforeClose: 4 },
    },
  ],
  "decorators": [
    "@ a @ b class A { @ c d ; @ e static f ( ) { } }",
    {
      ClassDeclaration: {
        decorators: [{ before: "" }, { before: 2 }],
        beforeClass: 4,
        beforeId: 5,
        beforeBody: 6,
      },
      Decorator: [
        { beforeExpression: 1 },
        { beforeExpression: 3 },
        { beforeExpression: 8 },
        { beforeExpression: 12 },
      ],
      ClassBody: { body: [{ before: 7 }, { before: 11 }], beforeClose: 19 },
      PropertyDefinition: { decorators: [{ before: "" }], beforeKey: 9, beforeSemicolon: 10 },
      MethodDefinition: {
        decorators: [{ before: "" }],
        beforeStatic: 13,
        beforeKey: 14,
        beforeValue: 15,
      },
      FunctionExpression: method(16),
      BlockStatement: block(18),
    },
  ],
  "this and super": [
    "class A extends B { a ( ) { super . b ; this } }",
    {
      ClassDeclaration: { beforeId: 1, beforeExtends: 2, beforeSuperClass: 3, beforeBody: 4 },
      ClassBody: { body: [{ before: 5 }], beforeClose: 15 },
      MethodDefinition: { beforeValue: 6 },
      FunctionExpression: method(7),
      BlockStatement: { body: [{ before: 9 }, { before: 13 }], beforeClose: 14 },
      ExpressionStatement: [{ beforeSemicolon: 12 }, {}],
      MemberExpression: { beforeDot: 10, beforeProperty: 11 },
    },
  ],
  "a private member": [
    "class A { #a ; b ( ) { this . #a } }",
    {
      ClassDeclaration: { beforeId: 1, beforeBody: 2 },
      ClassBody: { body: [{ before: 3 }, { before: 5 }], beforeClose: 13 },
      PropertyDefinition: { beforeSemicolon: 4 },
      MethodDefinition: { beforeValue: 6 },
      FunctionExpression: method(7),
      BlockStatement: { body: [{ before: 9 }], beforeClose: 12 },
      MemberExpression: { beforeDot: 10, beforeProperty: 11 },
    },
  ],
}
