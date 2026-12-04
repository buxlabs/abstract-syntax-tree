const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: this /foo;", () => {
  assert.deepStrictEqual(parse("this\n/foo;").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: { type: "ThisExpression" },
        right: { type: "Identifier", name: "foo" },
        operator: "/",
      },
    },
  ])
})
