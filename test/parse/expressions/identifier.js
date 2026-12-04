const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: a\\\\u0065", () => {
  assert.deepStrictEqual(parse("a\\u0065").body, [
    {
      type: "ExpressionStatement",
      expression: { type: "Identifier", name: "ae" },
    },
  ])
})
