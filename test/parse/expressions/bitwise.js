const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: a&b", () => {
  assert.deepStrictEqual(parse("a&b").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: { type: "Identifier", name: "a" },
        right: { type: "Identifier", name: "b" },
        operator: "&",
      },
    },
  ])
})

test("parse: x != y", () => {
  assert.deepStrictEqual(parse("x != y").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: { type: "Identifier", name: "x" },
        right: { type: "Identifier", name: "y" },
        operator: "!=",
      },
    },
  ])
})

test("parse: x <= y", () => {
  assert.deepStrictEqual(parse("x <= y").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: { type: "Identifier", name: "x" },
        right: { type: "Identifier", name: "y" },
        operator: "<=",
      },
    },
  ])
})
