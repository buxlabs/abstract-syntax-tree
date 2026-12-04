const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: ((a)) with preserveParens", () => {
  assert.deepStrictEqual(parse("((a))", { preserveParens: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ParenthesizedExpression",
        expression: {
          type: "ParenthesizedExpression",
          expression: { type: "Identifier", name: "a" },
        },
      },
    },
  ])
})
