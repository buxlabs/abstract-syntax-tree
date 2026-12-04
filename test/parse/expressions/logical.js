const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: a << b >> c >>> d", () => {
  assert.deepStrictEqual(parse("a << b >> c >>> d").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: {
          type: "BinaryExpression",
          left: {
            type: "BinaryExpression",
            left: { type: "Identifier", name: "a" },
            right: { type: "Identifier", name: "b" },
            operator: "<<",
          },
          right: { type: "Identifier", name: "c" },
          operator: ">>",
        },
        right: { type: "Identifier", name: "d" },
        operator: ">>>",
      },
    },
  ])
})
