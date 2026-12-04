const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: new x ** 2;", () => {
  assert.deepStrictEqual(parse("new x ** 2;").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: {
          type: "NewExpression",
          callee: { type: "Identifier", name: "x" },
          arguments: [],
        },
        right: { type: "Literal", value: 2 },
        operator: "**",
      },
    },
  ])
})

test("parse: +a * b ** c ** 3", () => {
  assert.deepStrictEqual(parse("+a * b ** c ** 3").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: {
          type: "UnaryExpression",
          operator: "+",
          argument: { type: "Identifier", name: "a" },
          prefix: true,
        },
        right: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "b" },
          right: {
            type: "BinaryExpression",
            left: { type: "Identifier", name: "c" },
            right: { type: "Literal", value: 3 },
            operator: "**",
          },
          operator: "**",
        },
        operator: "*",
      },
    },
  ])
})

test("parse: (base **= 3) === -27", () => {
  assert.deepStrictEqual(parse("(base **= 3) === -27").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: {
          type: "AssignmentExpression",
          left: { type: "Identifier", name: "base" },
          operator: "**=",
          right: { type: "Literal", value: 3 },
        },
        right: {
          type: "UnaryExpression",
          operator: "-",
          argument: { type: "Literal", value: 27 },
          prefix: true,
        },
        operator: "===",
      },
    },
  ])
})

test("parse: async function f() { await (2 ** 2); }", () => {
  assert.deepStrictEqual(parse("async function f() { await (2 ** 2); }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "f" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "AwaitExpression",
              argument: {
                type: "BinaryExpression",
                left: { type: "Literal", value: 2 },
                right: { type: "Literal", value: 2 },
                operator: "**",
              },
            },
          },
        ],
      },
      async: true,
      generator: false,
    },
  ])
})

test("parse: rejects -3 ** 2;", () => {
  assert.throws(() => parse("-3 ** 2;"), {
    name: "SyntaxError",
    message: "[1:3-1:5]: Unary expressions as the left operand of an exponentiation expression must be disambiguated with parentheses",
  })
})

test("parse: rejects async function f() { await 2 ** 2; }", () => {
  assert.throws(() => parse("async function f() { await 2 ** 2; }"), {
    name: "SyntaxError",
    message: "[1:29-1:31]: Unary expressions as the left operand of an exponentiation expression must be disambiguated with parentheses",
  })
})
