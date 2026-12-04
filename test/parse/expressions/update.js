const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: +a++ / 1", () => {
  assert.deepStrictEqual(parse("+a++ / 1").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: {
          type: "UnaryExpression",
          operator: "+",
          argument: {
            type: "UpdateExpression",
            argument: { type: "Identifier", name: "a" },
            operator: "++",
            prefix: false,
          },
          prefix: true,
        },
        right: { type: "Literal", value: 1 },
        operator: "/",
      },
    },
  ])
})

test("parse: \"foo\" ++bar", () => {
  assert.deepStrictEqual(parse("\"foo\"\n++bar").body, [
    {
      type: "ExpressionStatement",
      expression: { type: "Literal", value: "foo" },
      directive: "foo",
    },
    {
      type: "ExpressionStatement",
      expression: {
        type: "UpdateExpression",
        argument: { type: "Identifier", name: "bar" },
        operator: "++",
        prefix: true,
      },
    },
  ])
})

test("parse: rejects []++", () => {
  assert.throws(() => parse("[]++"), {
    name: "SyntaxError",
    message: "[1:2-1:4]: Invalid increment/decrement operand",
  })
})

test("parse: rejects --{x}", () => {
  assert.throws(() => parse("--{x}"), {
    name: "SyntaxError",
    message: "[1:4-1:5]: Invalid increment/decrement operand",
  })
})
